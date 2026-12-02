import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Connection,
  Model,
  QueryFilter,
  Schema,
  createConnection,
} from 'mongoose';

const REGEX_SPECIAL_CHARS = [
  '\\', '^', '$', '.', '|', '?', '*', '+', '(', ')', '[', ']', '{', '}',
];

function escapeRegExp(value: string): string {
  return REGEX_SPECIAL_CHARS.reduce(
    (escaped, char) => escaped.split(char).join(`\\${char}`),
    value,
  );
}

function dateBoundary(value: string, endOfDay: boolean): Date | null {
  const normalized =
    value.length === 10
      ? `${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`
      : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export interface MongoNotificationRecord {
  notificationId: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channel: string;
  status: string;
  readAt?: Date | null;
  sentAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MongoAuditLogRecord {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface MongoActivityLogRecord {
  _id?: string;
  actorId: string;
  title: string;
  detail: string;
  status: 'success' | 'failed' | 'warning' | 'info';
  source: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateMongoNotificationInput = Omit<
  MongoNotificationRecord,
  'createdAt' | 'updatedAt'
> & { createdAt?: Date };

export type CreateMongoAuditLogInput = Omit<
  MongoAuditLogRecord,
  'createdAt' | 'updatedAt'
>;

export type CreateMongoActivityLogInput = Omit<
  MongoActivityLogRecord,
  '_id' | 'createdAt' | 'updatedAt'
>;

export interface AdminNotificationView {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channel: string;
  status: string;
  readAt?: string | null;
  sentAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminActivityLogView {
  id: string;
  actorId: string;
  title: string;
  detail: string;
  status: 'success' | 'failed' | 'warning' | 'info';
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListMongoActivityLogsInput {
  q?: string;
  status?: string;
  source?: string;
  actorId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

const notificationSchema = new Schema<MongoNotificationRecord>(
  {
    notificationId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    data: { type: Schema.Types.Mixed, default: {} },
    channel: { type: String, required: true, default: 'EMAIL' },
    status: { type: String, required: true, default: 'PENDING' },
    readAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'notifications' },
);

notificationSchema.index({ userId: 1, status: 1, createdAt: -1 });

const auditLogSchema = new Schema<MongoAuditLogRecord>(
  {
    actorId: { type: String, required: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: 'audit_logs' },
);

auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });

const activityLogSchema = new Schema<MongoActivityLogRecord>(
  {
    actorId: { type: String, required: true },
    title: { type: String, required: true },
    detail: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: ['success', 'failed', 'warning', 'info'],
      default: 'info',
    },
    source: { type: String, required: true, default: 'dashboard' },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: 'activity_logs' },
);

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ status: 1, createdAt: -1 });
activityLogSchema.index({ source: 1, createdAt: -1 });
activityLogSchema.index({ actorId: 1, createdAt: -1 });

@Injectable()
export class MongoService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MongoService.name);
  private readonly services = [
    'AuditService',
    'NotificationService',
    'ActivityLedgerService',
  ];
  private connection?: Connection;
  private notificationModel?: Model<MongoNotificationRecord, {}, {}, { id: string }>;
  private auditLogModel?: Model<MongoAuditLogRecord, {}, {}, { id: string }>;
  private activityLogModel?: Model<MongoActivityLogRecord, {}, {}, { id: string }>;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    const uri = this.config.get<string>('MONGODB_URI')?.trim();
    if (!uri) {
      this.logger.warn(
        `MongoDB status: NOT CONNECTED (MONGODB_URI is not set). Services: ${this.services.join(', ')}. MongoDB persistence is disabled.`,
      );
      return;
    }

    const dbName = this.config.get<string>('MONGODB_DB')?.trim();

    try {
      this.connection = await createConnection(uri, {
        dbName: dbName || undefined,
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
        retryWrites: true,
      }).asPromise();

      this.notificationModel = this.connection.model(
        'MongoNotification',
        notificationSchema,
      );
      this.auditLogModel = this.connection.model(
        'MongoAuditLog',
        auditLogSchema,
      );
      this.activityLogModel = this.connection.model(
        'MongoActivityLog',
        activityLogSchema,
      );

      this.logger.log(
        `MongoDB status: CONNECTED${dbName ? ` (database: ${dbName})` : ''}. Services: ${this.services.join(', ')}.`,
      );
    } catch (error: any) {
      this.logger.error(
        `MongoDB status: NOT CONNECTED (${error?.message ?? 'unknown error'}). Services: ${this.services.join(', ')}. MongoDB persistence is disabled.`,
      );
      this.connection = undefined;
      this.notificationModel = undefined;
      this.auditLogModel = undefined;
      this.activityLogModel = undefined;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.connection) return;
    await this.connection.close();
    this.connection = undefined;
    this.notificationModel = undefined;
    this.auditLogModel = undefined;
    this.activityLogModel = undefined;
  }

  get isConnected(): boolean {
    return this.connection?.readyState === 1;
  }

  get databaseName(): string | undefined {
    return this.config.get<string>('MONGODB_DB')?.trim() || this.connection?.name;
  }

  async ping(): Promise<void> {
    const db = this.connection?.db;
    if (!db) {
      throw new Error('MongoDB connection is not established');
    }
    await db.admin().ping();
  }

  async writeNotification(input: CreateMongoNotificationInput): Promise<void> {
    if (!this.notificationModel) return;
    await this.notificationModel.create(input);
  }

  async updateNotificationStatus(
    notificationId: string,
    status: string,
    sentAt?: Date,
  ): Promise<void> {
    if (!this.notificationModel) return;

    const set: Partial<MongoNotificationRecord> = { status };
    if (sentAt) set.sentAt = sentAt;
    if (status === 'READ') set.readAt = new Date();

    await this.notificationModel.updateOne({ notificationId }, { $set: set });
  }

  async listUnreadNotifications(
    userId: string,
    limit = 50,
  ): Promise<AdminNotificationView[]> {
    if (!this.notificationModel) return [];

    const docs = await this.notificationModel
      .find({ userId, status: { $ne: 'READ' } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean()
      .exec();

    return docs.map((doc) => ({
      id: doc.notificationId,
      userId: doc.userId,
      type: doc.type,
      title: doc.title,
      body: doc.body,
      data: doc.data,
      channel: doc.channel,
      status: doc.status,
      readAt: doc.readAt ? new Date(doc.readAt).toISOString() : null,
      sentAt: doc.sentAt ? new Date(doc.sentAt).toISOString() : null,
      createdAt: new Date(doc.createdAt).toISOString(),
      updatedAt: new Date(doc.updatedAt).toISOString(),
    }));
  }

  async markNotificationRead(
    userId: string,
    notificationId: string,
  ): Promise<boolean> {
    if (!this.notificationModel) return false;

    const exists = await this.notificationModel.exists({
      userId,
      notificationId,
    });
    if (!exists) return false;

    await this.notificationModel.updateOne(
      { userId, notificationId },
      { $set: { status: 'READ', readAt: new Date() } },
    );

    return true;
  }

  async markAllNotificationsRead(userId: string): Promise<number> {
    if (!this.notificationModel) return 0;

    const result = await this.notificationModel.updateMany(
      { userId, status: { $ne: 'READ' } },
      { $set: { status: 'READ', readAt: new Date() } },
    );

    return result.modifiedCount;
  }

  async writeAuditLog(input: CreateMongoAuditLogInput): Promise<void> {
    if (!this.auditLogModel) return;
    await this.auditLogModel.create(input);
  }

  async writeActivityLog(input: CreateMongoActivityLogInput): Promise<void> {
    if (!this.activityLogModel) return;
    await this.activityLogModel.create(input);
  }

  async listActivityLogs(
    input: ListMongoActivityLogsInput = {},
  ): Promise<{ data: AdminActivityLogView[]; total: number }> {
    if (!this.activityLogModel) return { data: [], total: 0 };

    const safePage = Math.max(1, Math.trunc(input.page ?? 1));
    const safeLimit = Math.max(1, Math.min(Math.trunc(input.limit ?? 25), 100));
    const skip = (safePage - 1) * safeLimit;
    const filter: QueryFilter<MongoActivityLogRecord> = {};
    const search = input.q?.trim();

    if (search) {
      const expression = new RegExp(escapeRegExp(search), 'i');
      filter.$or = [
        { title: expression },
        { detail: expression },
        { source: expression },
        { actorId: expression },
      ];
    }
    if (input.status) {
      filter.status = input.status as MongoActivityLogRecord['status'];
    }
    if (input.source) filter.source = input.source;
    if (input.actorId) filter.actorId = input.actorId;

    const fromDate = input.from ? dateBoundary(input.from, false) : null;
    const toDate = input.to ? dateBoundary(input.to, true) : null;
    if (fromDate || toDate) {
      filter.createdAt = {
        ...(fromDate ? { $gte: fromDate } : {}),
        ...(toDate ? { $lte: toDate } : {}),
      };
    }

    const [docs, total] = await Promise.all([
      this.activityLogModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean()
        .exec(),
      this.activityLogModel.countDocuments(filter).exec(),
    ]);

    return {
      data: docs.map((doc) => ({
        id: String(doc._id),
        actorId: doc.actorId,
        title: doc.title,
        detail: doc.detail,
        status: doc.status,
        source: doc.source,
        createdAt: new Date(doc.createdAt).toISOString(),
        updatedAt: new Date(doc.updatedAt).toISOString(),
      })),
      total,
    };
  }
}
