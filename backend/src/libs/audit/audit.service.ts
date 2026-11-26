import { Injectable, Logger, Optional } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MongoService } from '../mongo/mongo.service';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly mongo?: MongoService,
  ) {}

  async write(data: {
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: Record<string, any>;
  }) {
    const record = {
      actorId: data.actorId,
      action: data.action,
      entityType: data.entityType,
      entityId: data.entityId,
      metadata: data.metadata || {},
    };

    await Promise.all([
      this.prisma.auditLog.create({ data: record }),
      this.writeToMongo(record),
    ]);
  }

  private async writeToMongo(
    record: Parameters<MongoService['writeAuditLog']>[0],
  ): Promise<void> {
    if (!this.mongo) return;

    try {
      await this.mongo.writeAuditLog(record);
    } catch (error: any) {
      this.logger.error(
        `Failed to write audit log to MongoDB: ${error?.message ?? 'unknown error'}`,
      );
    }
  }
}
