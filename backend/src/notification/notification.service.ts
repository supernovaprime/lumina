import { Injectable, Logger, Optional } from '@nestjs/common';
import { PrismaService } from '../libs/prisma/prisma.service';
import { EmailService } from '../libs/email/email.service';
import { SmsService } from '../libs/sms/sms.service';
import { MongoService } from '../libs/mongo/mongo.service';

export type NotificationType =
  | 'booking-created'
  | 'payment-succeeded'
  | 'booking-confirmed'
  | 'booking-cancelled'
  | 'reminder-24h'
  | 'reminder-2h'
  | 'review-request'
  | 'business-approved'
  | 'business-rejected'
  | 'admin-business-approved'
  | 'admin-business-rejected'
  | 'refund-processed'
  | 'password-reset'
  | 'email-verification';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly sms: SmsService,
    @Optional() private readonly mongo?: MongoService,
  ) {}

  async enqueue(
    type: NotificationType,
    userId: string,
    data: Record<string, any>,
    channel: 'EMAIL' | 'SMS' | 'IN_APP' = 'EMAIL',
  ): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, phone: true, isActive: true },
    });
    if (!user) {
      this.logger.warn(`Notification target user ${userId} not found`);
      return '';
    }

    const template = this.getTemplate(type, data);
    if (!template) {
      this.logger.warn(`No template for notification type: ${type}`);
      return '';
    }

    const notification = await this.prisma.notification.create({
      data: {
        userId,
        type,
        title: template.title,
        body: template.body,
        data: data as any,
        channel,
        status: 'PENDING',
      },
    });

    await this.persistToMongo({
      notificationId: notification.id,
      userId,
      type,
      title: template.title,
      body: template.body,
      data: data as Record<string, unknown>,
      channel,
      status: 'PENDING',
      sentAt: notification.sentAt,
      createdAt: notification.createdAt,
    });

    try {
      if (channel === 'IN_APP') {
        await this.updateStatus(notification.id, 'SENT', new Date());
      } else if (channel === 'EMAIL' && user.email) {
        await this.email.send({
          to: user.email,
          subject: template.subject,
          html: template.body,
        });
        await this.updateStatus(notification.id, 'SENT', new Date());
      } else if (channel === 'SMS') {
        const phone = user.phone;
        if (phone) {
          const result = await this.sms.send({
            to: phone,
            message: `${template.subject}\n\n${template.body}`,
          });
          if (result.success) {
            await this.updateStatus(notification.id, 'SENT', new Date());
          } else {
            await this.updateStatus(notification.id, 'FAILED');
          }
        } else {
          this.logger.warn(`No phone number for user ${userId}, SMS not sent`);
          await this.updateStatus(notification.id, 'FAILED');
        }
      }
    } catch (err: any) {
      this.logger.error(
        `Failed to send notification ${notification.id}: ${err.message}`,
      );
      await this.updateStatus(notification.id, 'FAILED');
    }

    return notification.id;
  }

  async notifyBookingCreated(bookingId: string): Promise<void> {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      relationLoadStrategy: 'join',
      select: {
        date: true,
        timeSlot: true,
        customer: {
          select: { userId: true, firstName: true, lastName: true },
        },
        business: { select: { ownerId: true, name: true } },
        service: { select: { name: true } },
      },
    });
    if (!booking) return;

    await this.enqueue('booking-created', booking.customer.userId, {
      bookingId,
      businessName: booking.business.name,
      serviceName: booking.service.name,
      date: booking.date,
      startTime: booking.timeSlot,
    });

    await this.enqueue('booking-created', booking.business.ownerId, {
      bookingId,
      customerName: `${booking.customer.firstName} ${booking.customer.lastName}`,
      serviceName: booking.service.name,
      date: booking.date,
      startTime: booking.timeSlot,
    });
  }

  async notifyBookingCancelled(bookingId: string): Promise<void> {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      relationLoadStrategy: 'join',
      select: {
        cancelReason: true,
        customer: {
          select: { userId: true, firstName: true, lastName: true },
        },
        business: { select: { ownerId: true, name: true } },
        service: { select: { name: true } },
      },
    });
    if (!booking) return;

    await this.enqueue('booking-cancelled', booking.customer.userId, {
      bookingId,
      businessName: booking.business.name,
      cancelReason: booking.cancelReason,
    });

    await this.enqueue('booking-cancelled', booking.business.ownerId, {
      bookingId,
      customerName: `${booking.customer.firstName} ${booking.customer.lastName}`,
      cancelReason: booking.cancelReason,
    });
  }

  async notifyPaymentSucceeded(bookingId: string): Promise<void> {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      relationLoadStrategy: 'join',
      select: {
        totalPrice: true,
        customer: { select: { userId: true } },
        business: { select: { name: true } },
        service: { select: { name: true } },
      },
    });
    if (!booking) return;

    await this.enqueue('payment-succeeded', booking.customer.userId, {
      bookingId,
      businessName: booking.business.name,
      serviceName: booking.service.name,
      amount: booking.totalPrice,
      currency: 'USD',
    });
  }

  async notifyReviewRequest(bookingId: string): Promise<void> {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      relationLoadStrategy: 'join',
      select: {
        totalPrice: true,
        customer: { select: { userId: true } },
        business: { select: { name: true } },
        service: { select: { name: true } },
      },
    });
    if (!booking) return;

    await this.enqueue('review-request', booking.customer.userId, {
      bookingId,
      businessName: booking.business.name,
      serviceName: booking.service.name,
    });
  }

  private async persistToMongo(
    record: Parameters<MongoService['writeNotification']>[0],
  ): Promise<void> {
    if (!this.mongo) return;

    try {
      await this.mongo.writeNotification(record);
    } catch (error: any) {
      this.logger.error(
        `Failed to persist notification ${record.notificationId} to MongoDB: ${error?.message ?? 'unknown error'}`,
      );
    }
  }

  private async updateStatus(
    notificationId: string,
    status: string,
    sentAt?: Date,
  ): Promise<void> {
    await this.prisma.notification.update({
      where: { id: notificationId },
      data: sentAt ? { status, sentAt } : { status },
    });

    if (!this.mongo) return;

    try {
      await this.mongo.updateNotificationStatus(notificationId, status, sentAt);
    } catch (error: any) {
      this.logger.error(
        `Failed to update notification ${notificationId} in MongoDB: ${error?.message ?? 'unknown error'}`,
      );
    }
  }

  private getTemplate(type: NotificationType, data: Record<string, any>) {
    const templates: Record<
      NotificationType,
      (d: Record<string, any>) => {
        subject: string;
        title: string;
        body: string;
      }
    > = {
      'booking-created': (d) => ({
        subject: `Booking Confirmed - ${d.businessName}`,
        title: 'Booking Created',
        body: `Your booking at ${d.businessName} for ${d.serviceName} on ${d.date} at ${d.startTime} has been created.`,
      }),
      'payment-succeeded': (d) => ({
        subject: `Payment Received - ${d.businessName}`,
        title: 'Payment Successful',
        body: `Your payment of $${(Number(d.amount) || 0).toFixed(2)} ${d.currency} for ${d.serviceName} at ${d.businessName} was successful.`,
      }),
      'booking-confirmed': (d) => ({
        subject: `Booking Confirmed - ${d.businessName}`,
        title: 'Booking Confirmed',
        body: `Your booking at ${d.businessName} for ${d.serviceName} has been confirmed.`,
      }),
      'booking-cancelled': (d) => ({
        subject: `Booking Cancelled`,
        title: 'Booking Cancelled',
        body: `Your booking at ${d.businessName} has been cancelled. Reason: ${d.cancelReason || 'Not specified'}`,
      }),
      'reminder-24h': (d) => ({
        subject: `Reminder: Booking tomorrow at ${d.businessName}`,
        title: 'Booking Reminder',
        body: `Reminder: You have a booking at ${d.businessName} for ${d.serviceName} tomorrow at ${d.startTime}.`,
      }),
      'reminder-2h': (d) => ({
        subject: `Reminder: Booking in 2 hours`,
        title: 'Booking Reminder',
        body: `Reminder: You have a booking at ${d.businessName} in 2 hours.`,
      }),
      'review-request': (d) => ({
        subject: `How was your experience at ${d.businessName}?`,
        title: 'Leave a Review',
        body: `How was your ${d.serviceName} at ${d.businessName}? Leave a review to help others.`,
      }),
      'business-approved': (d) => ({
        subject: `Your business has been approved!`,
        title: 'Business Approved',
        body: `Congratulations! Your business "${d.businessName}" has been approved and is now visible to customers.`,
      }),
      'business-rejected': (d) => ({
        subject: `Business verification update`,
        title: 'Business Not Approved',
        body: `Your business "${d.businessName}" was not approved.${d.reason ? ` Reason: ${d.reason}` : ''}`,
      }),
      'admin-business-approved': (d) => ({
        subject: `Business approved`,
        title: 'Business Approved',
        body: `You approved "${d.businessName}".`,
      }),
      'admin-business-rejected': (d) => ({
        subject: `Business rejected`,
        title: 'Business Rejected',
        body: `You rejected "${d.businessName}".${d.reason ? ` Reason: ${d.reason}` : ''}`,
      }),
      'refund-processed': (d) => ({
        subject: `Refund Processed`,
        title: 'Refund Processed',
        body: `Your refund has been processed.`,
      }),
      'password-reset': (d) => ({
        subject: `Password Reset Request`,
        title: 'Password Reset',
        body: `You requested a password reset. Use the following code to reset your password: ${d.token}. This code expires in 1 hour. If you did not request this, please ignore this email.`,
      }),
      'email-verification': (d) => ({
        subject: `Verify Your Email Address`,
        title: 'Email Verification',
        body: `Welcome to Lumina! Please verify your email address using the following code: ${d.token}. This code expires in 24 hours.`,
      }),
    };

    return templates[type]?.(data);
  }
}
