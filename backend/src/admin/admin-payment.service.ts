import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../libs/prisma/prisma.service';
import { ListAdminPaymentsDto } from './dto/list-admin-payments.dto';

@Injectable()
export class AdminPaymentService {
  constructor(private readonly prisma: PrismaService) {}

  async listPayments(dto: ListAdminPaymentsDto = {}) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 25;
    const where: any = {};

    if (dto.status) where.status = dto.status;
    if (dto.method) where.method = dto.method;
    if (dto.businessId) where.booking = { ...where.booking, businessId: dto.businessId };
    if (dto.customerId) where.booking = { ...where.booking, customerId: dto.customerId };
    if (dto.q) {
      const term = dto.q.trim();
      if (term) {
        where.OR = [
          { id: { contains: term, mode: 'insensitive' } },
          { transactionId: { contains: term, mode: 'insensitive' } },
          { booking: { business: { name: { contains: term, mode: 'insensitive' } } } },
          { booking: { customer: { firstName: { contains: term, mode: 'insensitive' } } } },
          { booking: { customer: { lastName: { contains: term, mode: 'insensitive' } } } },
        ];
      }
    }
    if (dto.from || dto.to) {
      where.createdAt = {};
      if (dto.from) where.createdAt.gte = new Date(dto.from);
      if (dto.to) where.createdAt.lte = new Date(dto.to);
    }

    const payments = await this.prisma.payment.findMany({
      where,
      relationLoadStrategy: 'join',
      include: {
        booking: {
          include: {
            customer: { select: { firstName: true, lastName: true } },
            business: { select: { name: true } },
            service: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const total = await this.prisma.payment.count({ where });
    const grouped = await this.prisma.payment.groupBy({
      by: ['status'],
      where,
      _sum: { amount: true },
      _count: { _all: true },
    });

    const summary = grouped.reduce(
      (result, row) => {
        const amount = Number(row._sum.amount ?? 0);
        const count = row._count._all;
        result.totalAmount += amount;
        if (row.status === 'COMPLETED') {
          result.completedAmount += amount;
          result.completedCount += count;
        } else if (row.status === 'REFUNDED' || row.status === 'PARTIAL_REFUNDED') {
          result.refundedAmount += amount;
          result.refundedCount += count;
        } else if (row.status === 'FAILED') {
          result.failedCount += count;
        } else if (row.status === 'PROCESSING') {
          result.processingCount += count;
        }
        return result;
      },
      {
        totalAmount: 0,
        completedAmount: 0,
        refundedAmount: 0,
        completedCount: 0,
        failedCount: 0,
        refundedCount: 0,
        processingCount: 0,
      },
    );

    return {
      data: payments.map((payment) => this.toPayment(payment)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
      summary,
    };
  }

  async getPayment(id: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      relationLoadStrategy: 'join',
      include: {
        booking: {
          include: {
            customer: {
              include: { user: { select: { email: true } } },
            },
            business: { select: { name: true } },
            service: { select: { name: true } },
          },
        },
        refunds: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!payment) throw new NotFoundException('Payment not found');

    return { data: this.toPaymentDetail(payment) };
  }

  private toPayment(payment: any) {
    return {
      id: payment.id,
      bookingId: payment.bookingId,
      amount: Number(payment.amount),
      currency: payment.currency,
      status: payment.status,
      method: payment.method,
      transactionId: payment.transactionId,
      createdAt: payment.createdAt.toISOString(),
      updatedAt: payment.updatedAt.toISOString(),
      booking: {
        id: payment.booking.id,
        date: payment.booking.date.toISOString(),
        status: payment.booking.status,
        totalPrice: Number(payment.booking.totalPrice),
        customer: payment.booking.customer
          ? {
              firstName: payment.booking.customer.firstName,
              lastName: payment.booking.customer.lastName,
            }
          : null,
        business: payment.booking.business
          ? { name: payment.booking.business.name }
          : null,
        service: payment.booking.service
          ? { name: payment.booking.service.name }
          : null,
      },
    };
  }

  private toPaymentDetail(payment: any) {
    return {
      ...this.toPayment(payment),
      booking: {
        ...this.toPayment(payment).booking,
        customer: payment.booking.customer
          ? {
              firstName: payment.booking.customer.firstName,
              lastName: payment.booking.customer.lastName,
              email: payment.booking.customer.user?.email ?? null,
            }
          : null,
      },
      refunds: payment.refunds.map((refund: any) => ({
        id: refund.id,
        amountCents: refund.amountCents,
        reason: refund.reason,
        status: refund.status,
        stripeRefundId: refund.stripeRefundId,
        createdAt: refund.createdAt.toISOString(),
      })),
    };
  }
}
