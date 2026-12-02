import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  Logger,
  Optional,
} from '@nestjs/common';
import { JwtAuthGuard } from '../libs/common/guards/jwt-auth.guard';
import { CurrentUser } from '../libs/common/decorators/current-user.decorator';
import { PrismaService } from '../libs/prisma/prisma.service';
import { MongoService } from '../libs/mongo/mongo.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
  private readonly logger = new Logger(NotificationController.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly mongo?: MongoService,
  ) {}

  @Get()
  async list(
    @CurrentUser() user: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const p = page ? parseInt(page) : 1;
    const l = limit ? parseInt(limit) : 20;

    const userId = this.currentUserId(user);
    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (p - 1) * l,
        take: l,
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);

    return {
      data: notifications,
      meta: { page: p, limit: l, total, totalPages: Math.ceil(total / l) },
    };
  }

  @Patch(':id/read')
  async markAsRead(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const userId = this.currentUserId(user);
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification || notification.userId !== userId) {
      return { message: 'Notification not found' };
    }

    await this.prisma.notification.update({
      where: { id },
      data: { status: 'READ' },
    });
    await this.syncMongo(() => this.mongo!.markNotificationRead(userId, id));

    return { message: 'Notification marked as read' };
  }

  @Patch('read-all')
  async markAllAsRead(@CurrentUser() user: any) {
    const userId = this.currentUserId(user);
    await this.prisma.notification.updateMany({
      where: { userId, status: { not: 'READ' } },
      data: { status: 'READ' },
    });
    await this.syncMongo(() => this.mongo!.markAllNotificationsRead(userId));

    return { message: 'All notifications marked as read' };
  }

  private currentUserId(user: any): string {
    return user?.id ?? user?.userId ?? '';
  }

  private async syncMongo(action: () => Promise<unknown>): Promise<void> {
    if (!this.mongo) return;

    try {
      await action();
    } catch (error: any) {
      this.logger.error(
        `MongoDB notification sync failed: ${error?.message ?? 'unknown error'}`,
      );
    }
  }
}
