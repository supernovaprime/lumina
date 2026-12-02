import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../libs/prisma/prisma.service';
import { CacheService } from '../libs/cache/cache.service';
import { AuditService } from '../libs/audit/audit.service';
import { EmailService } from '../libs/email/email.service';
import { MongoService } from '../libs/mongo/mongo.service';
import { NotificationService, NotificationType } from '../notification/notification.service';
import { ListUsersDto } from './dto/list-users.dto';
import { UpdateAdminSettingsDto } from './dto/update-admin-settings.dto';
import { CloudinaryService } from '../libs/cloudinary/cloudinary.service';
import { ListBusinessesDto } from './dto/list-businesses.dto';
import { VerifyBusinessDto } from './dto/verify-business.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateActivityLogDto } from './dto/create-activity-log.dto';
import { ListActivityLogsDto } from './dto/list-activity-logs.dto';
import * as bcrypt from 'bcrypt';

export type AdminSettings = {
  appearance: {
    theme: 'system' | 'light' | 'dark';
    density: 'comfortable' | 'compact';
  };
  dashboard: {
    defaultRange: '7 days' | '30 days' | '90 days';
    pageSize: number;
  };
  localization: {
    timezone: string;
    dateFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
    currency: 'GHC' | 'USD';
  };
  notifications: {
    email: boolean;
    sms: boolean;
    inApp: boolean;
  };
  privacy: {
    showProfileToCustomers: boolean;
    showProfileToBusinesses: boolean;
  };
};

const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  appearance: { theme: 'system', density: 'comfortable' },
  dashboard: { defaultRange: '30 days', pageSize: 20 },
  localization: { timezone: 'Africa/Accra', dateFormat: 'DD/MM/YYYY', currency: 'GHC' },
  notifications: { email: true, sms: true, inApp: true },
  privacy: { showProfileToCustomers: false, showProfileToBusinesses: true },
};

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
    private readonly email: EmailService,
    @Optional() private readonly notifications?: NotificationService,
    @Optional() private readonly mongo?: MongoService,
    @Optional() private readonly cloudinary?: CloudinaryService,
  ) {}

  private normalizeSettings(value: unknown): AdminSettings {
    const stored = value && typeof value === 'object' ? value as Partial<AdminSettings> : {};
    return {
      appearance: { ...DEFAULT_ADMIN_SETTINGS.appearance, ...(stored.appearance ?? {}) },
      dashboard: { ...DEFAULT_ADMIN_SETTINGS.dashboard, ...(stored.dashboard ?? {}) },
      localization: { ...DEFAULT_ADMIN_SETTINGS.localization, ...(stored.localization ?? {}) },
      notifications: { ...DEFAULT_ADMIN_SETTINGS.notifications, ...(stored.notifications ?? {}) },
      privacy: { ...DEFAULT_ADMIN_SETTINGS.privacy, ...(stored.privacy ?? {}) },
    };
  }

  async getAdminSettings(adminId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { settings: true },
    });
    if (!user) throw new NotFoundException('Admin not found');

    return { data: this.normalizeSettings(user.settings) };
  }

  async updateAdminSettings(adminId: string, dto: UpdateAdminSettingsDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { settings: true },
    });
    if (!user) throw new NotFoundException('Admin not found');

    const current = this.normalizeSettings(user.settings);
    const settings: AdminSettings = {
      appearance: { ...current.appearance, ...(dto.appearance ?? {}) },
      dashboard: { ...current.dashboard, ...(dto.dashboard ?? {}) },
      localization: { ...current.localization, ...(dto.localization ?? {}) },
      notifications: { ...current.notifications, ...(dto.notifications ?? {}) },
      privacy: { ...current.privacy, ...(dto.privacy ?? {}) },
    };

    await this.prisma.user.update({
      where: { id: adminId },
      data: { settings },
      select: { id: true },
    });

    await this.audit.write({
      actorId: adminId,
      action: 'ADMIN_SETTINGS_UPDATED',
      entityType: 'USER',
      entityId: adminId,
      metadata: { sections: Object.keys(dto) },
    });

    return { data: settings };
  }

  // ─── Dashboard ──────────────────────────────────────────────

  async getDashboardMetrics() {
    const cached = await this.cache.get(CacheService.dashboardKey());
    if (cached) return cached;

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // One round trip instead of five simultaneous COUNT/aggregate queries.
    // Supabase's pooler is the bottleneck, so reducing connection pressure
    // matters more than the individual query plans here.
    const rows = await this.prisma.$queryRaw<
      Array<{
        bookingsToday: number;
        revenueMTD: number;
        activeBusinesses: number;
        pendingVerifications: number;
        totalUsers: number;
      }>
    >`
      SELECT
        (SELECT COUNT(*)::int
           FROM "Booking"
          WHERE "createdAt" >= ${startOfDay(now)}
            AND "createdAt" <= ${endOfDay(now)}) AS "bookingsToday",
        (SELECT COALESCE(SUM("amount"), 0)::float8
           FROM "Payment"
          WHERE "status" = 'COMPLETED'
            AND "createdAt" >= ${monthStart}
            AND "createdAt" <= ${endOfDay(now)}) AS "revenueMTD",
        (SELECT COUNT(*)::int
           FROM "Business"
          WHERE "isActive" = true) AS "activeBusinesses",
        (SELECT COUNT(*)::int
           FROM "Business"
          WHERE "verificationStatus" = 'PENDING') AS "pendingVerifications",
        (SELECT COUNT(*)::int
           FROM "User"
          WHERE "isActive" = true) AS "totalUsers"
    `;

    const row = rows[0];
    const metrics = {
      bookingsToday: Number(row?.bookingsToday ?? 0),
      revenueMTD: Number(row?.revenueMTD ?? 0),
      activeBusinesses: Number(row?.activeBusinesses ?? 0),
      pendingVerifications: Number(row?.pendingVerifications ?? 0),
      totalUsers: Number(row?.totalUsers ?? 0),
    };

    await this.cache.set(CacheService.dashboardKey(), metrics, 60);
    return metrics;
  }

  // ─── User Management ────────────────────────────────────────

  async listUsers(dto: ListUsersDto) {
    const {
      role,
      q,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = dto;
    const term = q?.trim();
    const cacheKey = CacheService.adminUsersKey(
      [role ?? 'all', term ?? '', page, limit, sortBy, sortOrder].join('|'),
    );

    const cached = await this.cache.get<{
      data: any[];
      meta: { page: number; limit: number; total: number; totalPages: number };
    }>(cacheKey);
    if (cached) return cached;

    const where: any = {};
    if (role) where.role = role;
    if (term) {
      where.OR = [
        { email: { contains: term, mode: 'insensitive' } },
        { customer: { firstName: { contains: term, mode: 'insensitive' } } },
        { customer: { lastName: { contains: term, mode: 'insensitive' } } },
        { business: { name: { contains: term, mode: 'insensitive' } } },
      ];
    }

    const users = await this.prisma.user.findMany({
      where,
      relationLoadStrategy: 'join',
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        customer: {
          select: {
            firstName: true,
            lastName: true,
            phone: true,
            _count: { select: { vehicles: true, bookings: true } },
          },
        },
        business: {
          select: {
            name: true,
            _count: { select: { services: true, bookings: true } },
          },
        },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    });
    const total = await this.prisma.user.count({ where });

    const result = {
      data: users.map((u) => this.formatUser(u)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    await this.cache.set(cacheKey, result, 30);
    return result;
  }

  async getUserDetail(id: string) {
    const cacheKey = CacheService.adminUserKey(id);
    const cached = await this.cache.get<{ data: any }>(cacheKey);
    if (cached) return cached;

    const user = await this.prisma.user.findUnique({
      where: { id },
      relationLoadStrategy: 'join',
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        customer: {
          select: {
            firstName: true,
            lastName: true,
            phone: true,
            vehicles: {
              select: {
                id: true,
                make: true,
                model: true,
                year: true,
                color: true,
                licensePlate: true,
                type: true,
                size: true,
                createdAt: true,
              },
              orderBy: { createdAt: 'desc' },
            },
            bookings: {
              orderBy: { createdAt: 'desc' },
              take: 10,
              select: {
                id: true,
                date: true,
                timeSlot: true,
                status: true,
                totalPrice: true,
                notes: true,
                createdAt: true,
                service: { select: { name: true } },
                business: { select: { name: true } },
              },
            },
            _count: {
              select: {
                vehicles: true,
                bookings: true,
                reviews: true,
                favorites: true,
              },
            },
          },
        },
        business: {
          select: {
            name: true,
            services: {
              select: {
                id: true,
                name: true,
                category: true,
                basePrice: true,
                durationMinutes: true,
                isActive: true,
              },
              orderBy: { name: 'asc' },
            },
            _count: {
              select: {
                services: true,
                bookings: true,
                reviews: true,
              },
            },
          },
        },
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const result = { data: this.formatUserDetail(user) };
    await this.cache.set(cacheKey, result, 60);
    return result;
  }

  async activateUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, isActive: true },
    });
    if (!user) throw new NotFoundException('User not found');
    if (user.isActive) throw new ConflictException('User is already active');

    await this.prisma.user.update({
      where: { id },
      data: { isActive: true },
    });

    await this.invalidateUserCaches(id);

    return {
      data: { id, isActive: true, message: 'User activated successfully' },
    };
  }

  async deactivateUser(id: string, reason?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        isActive: true,
        customer: { select: { id: true } },
        business: { select: { id: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    if (!user.isActive) throw new ConflictException('User is already inactive');

    let bookingsCancelled = 0;

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          isActive: false,
          tokenVersion: { increment: 1 },
        },
      });

      await tx.refreshToken.deleteMany({ where: { userId: id } });

      if (user.customer) {
        const result = await tx.booking.updateMany({
          where: {
            customerId: user.customer.id,
            status: { in: ['PENDING', 'CONFIRMED'] },
            date: { gte: new Date() },
          },
          data: {
            status: 'CANCELLED',
            cancelReason: reason || 'Account deactivated by admin',
            cancelledBy: 'ADMIN',
          },
        });
        bookingsCancelled = result.count;
      }

      if (user.business) {
        await tx.business.update({
          where: { id: user.business.id },
          data: { isActive: false },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: id,
          action: 'USER_DEACTIVATED',
          entityType: 'USER',
          entityId: id,
          metadata: { reason, bookingsCancelled },
        },
      });
    });

    await this.invalidateUserCaches(id, user.business?.id);

    await this.email.send({
      to: user.email,
      subject: 'Account Deactivated',
      html: `<p>Your account has been deactivated. Reason: ${reason || 'No reason provided'}</p>`,
    });

    return {
      data: {
        id,
        isActive: false,
        sessionsRevoked: true,
        bookingsCancelled,
        message: 'User deactivated successfully',
      },
    };
  }

  async createUser(dto: CreateUserDto, adminId: string) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });
    if (existing) throw new ConflictException('Email already registered');

    const hashedPassword = await this.hashPassword(dto.password);

    const user = await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: dto.email,
          passwordHash: hashedPassword,
          role: dto.role || 'CUSTOMER',
          isActive: true,
          emailVerified: null,
        },
        select: { id: true, email: true, role: true, isActive: true, createdAt: true },
      });

      if (dto.role === 'BUSINESS') {
        await tx.business.create({
          data: {
            ownerId: newUser.id,
            name: `${dto.firstName} ${dto.lastName}'s Business`,
            email: dto.email,
            phone: dto.phone || '',
            address: '',
            city: '',
            state: '',
            zipCode: '',
            latitude: 0,
            longitude: 0,
            isActive: false,
            isVerified: false,
            verificationStatus: 'PENDING',
            timezone: 'Africa/Accra',
          },
        });
      } else {
        await tx.customer.create({
          data: {
            userId: newUser.id,
            firstName: dto.firstName,
            lastName: dto.lastName,
            phone: dto.phone || null,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'USER_CREATED',
          entityType: 'USER',
          entityId: newUser.id,
          metadata: { email: dto.email, role: dto.role },
        },
      });

      return newUser;
    });

    await this.invalidateUserCaches(user.id);
    await this.cache.invalidate('admin:users:*');

    const roleLabel =
      dto.role === 'BUSINESS' ? 'Business' : dto.role === 'ADMIN' ? 'Admin' : 'Customer';
    await this.syncMongo(
      () =>
        this.mongo!.writeActivityLog({
          actorId: adminId,
          title: `${roleLabel} account created`,
          detail: `${dto.email} was added to Lumina by an administrator.`,
          status: 'success',
          source: 'accounts',
        }),
      undefined,
    );

    return { data: { ...user, message: 'User created successfully' } };
  }

  async updateUser(id: string, dto: UpdateUserDto, adminId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
        business: { select: { id: true, name: true, phone: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const updateData: any = {};
    if (dto.firstName !== undefined) updateData.firstName = dto.firstName;
    if (dto.lastName !== undefined) updateData.lastName = dto.lastName;
    if (dto.phone !== undefined) updateData.phone = dto.phone;
    if (dto.role !== undefined) updateData.role = dto.role;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

    if (Object.keys(updateData).length === 0) {
      return { data: { ...user, message: 'No changes made' } };
    }

    await this.prisma.$transaction(async (tx) => {
      if (dto.role && dto.role !== user.role) {
        if (dto.role === 'BUSINESS') {
          await tx.business.create({
            data: {
              ownerId: user.id,
              name: `${dto.firstName || user.customer?.firstName || 'New'} ${dto.lastName || user.customer?.lastName || 'Business'}'s Business`,
              email: user.email,
              phone: dto.phone || user.customer?.phone || '',
              address: '',
              city: '',
              state: '',
              zipCode: '',
              latitude: 0,
              longitude: 0,
              isActive: false,
              isVerified: false,
              verificationStatus: 'PENDING',
              timezone: 'Africa/Accra',
            },
          });
          if (user.customer) {
            await tx.customer.delete({ where: { userId: user.id } });
          }
        } else if (dto.role === 'CUSTOMER') {
          await tx.customer.create({
            data: {
              userId: user.id,
              firstName: dto.firstName || user.customer?.firstName || 'New',
              lastName: dto.lastName || user.customer?.lastName || 'User',
              phone: dto.phone || user.customer?.phone || null,
            },
          });
          if (user.business) {
            await tx.business.delete({ where: { id: user.business.id } });
          }
        } else if (dto.role === 'ADMIN') {
          if (user.customer) await tx.customer.delete({ where: { userId: user.id } });
          if (user.business) await tx.business.delete({ where: { id: user.business.id } });
        }
      } else if (user.customer) {
        await tx.customer.update({
          where: { userId: user.id },
          data: {
            firstName: dto.firstName ?? user.customer.firstName,
            lastName: dto.lastName ?? user.customer.lastName,
            phone: dto.phone ?? user.customer.phone,
          },
        });
      } else if (user.business) {
        await tx.business.update({
          where: { id: user.business.id },
          data: {
            name: dto.firstName && dto.lastName ? `${dto.firstName} ${dto.lastName}'s Business` : user.business.name,
            phone: dto.phone ?? user.business.phone,
          },
        });
      }

      await tx.user.update({
        where: { id },
        data: updateData,
      });

      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'USER_UPDATED',
          entityType: 'USER',
          entityId: id,
          metadata: { changes: updateData },
        },
      });
    });

    await this.invalidateUserCaches(id, user.business?.id);
    await this.cache.invalidate('admin:users:*');

    return { data: { ...user, ...updateData, message: 'User updated successfully' } };
  }

  async getAdminProfile(adminId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { id: true, email: true, avatar: true, customer: { select: { firstName: true, lastName: true } }, business: { select: { name: true } } },
    });
    if (!user) throw new NotFoundException('Admin not found');

    const name = user.customer
      ? `${user.customer.firstName} ${user.customer.lastName}`
      : user.business?.name ?? null;

    return { data: { id: user.id, email: user.email, name, avatarUrl: user.avatar } };
  }

  async updateAdminProfile(adminId: string, dto: { name?: string; currentPassword?: string; newPassword?: string }) {
    const user = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { id: true, passwordHash: true, customer: { select: { id: true } }, business: { select: { id: true } } },
    });
    if (!user) throw new NotFoundException('Admin not found');

    const updateData: any = {};

    if (dto.newPassword) {
      if (!dto.currentPassword) throw new ConflictException('Current password is required');
      const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
      if (!valid) throw new ConflictException('Current password is incorrect');
      updateData.passwordHash = await this.hashPassword(dto.newPassword);
    }

    if (Object.keys(updateData).length === 0 && !dto.name) {
      const currentUser = await this.prisma.user.findUnique({
        where: { id: adminId },
        select: { id: true, email: true, avatar: true, customer: { select: { firstName: true, lastName: true } }, business: { select: { name: true } } },
      });
      const currentName = currentUser?.customer
        ? `${currentUser.customer.firstName} ${currentUser.customer.lastName}`
        : currentUser?.business?.name ?? null;
      return { data: { id: currentUser!.id, email: currentUser!.email, name: currentName, avatarUrl: currentUser!.avatar, message: 'No changes made' } };
    }

    if (dto.name !== undefined) {
      const nameParts = dto.name.trim().split(/\s+/);
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      if (user.customer) {
        await this.prisma.customer.update({
          where: { userId: adminId },
          data: { firstName, lastName },
        });
      } else if (user.business) {
        await this.prisma.business.update({
          where: { id: user.business.id },
          data: { name: dto.name.trim() },
        });
      }
    }

    const updated = await this.prisma.user.update({
      where: { id: adminId },
      data: updateData,
      select: { id: true, email: true, avatar: true, customer: { select: { firstName: true, lastName: true } }, business: { select: { name: true } } },
    });

    const updatedName = updated.customer
      ? `${updated.customer.firstName} ${updated.customer.lastName}`
      : updated.business?.name ?? null;

    await this.audit.write({
      actorId: adminId,
      action: 'ADMIN_PROFILE_UPDATED',
      entityType: 'USER',
      entityId: adminId,
      metadata: { changes: Object.keys({ ...updateData, name: dto.name }) },
    });

    return { data: { id: updated.id, email: updated.email, name: updatedName, avatarUrl: updated.avatar } };
  }

  async uploadAdminAvatar(adminId: string, file: Express.Multer.File) {
    const user = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('Admin not found');
    if (!this.cloudinary) throw new BadRequestException('Cloudinary is not configured');

    const upload = await this.cloudinary.uploadImage(file, 'lumina/admin-avatars');

    const updated = await this.prisma.user.update({
      where: { id: adminId },
      data: { avatar: upload.url },
      select: { id: true, avatar: true },
    });

    await this.audit.write({
      actorId: adminId,
      action: 'ADMIN_AVATAR_UPLOADED',
      entityType: 'USER',
      entityId: adminId,
      metadata: { publicId: upload.publicId },
    });

    return { data: { avatarUrl: updated.avatar } };
  }

  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }

  // ─── Business Management ────────────────────────────────────

  async listBusinesses(dto: ListBusinessesDto) {
    const { status, isActive, q, page = 1, limit = 20 } = dto;
    const cacheKey = CacheService.adminBusinessesKey(
      [status ?? 'all', isActive ?? 'all', q?.trim() ?? '', page, limit].join(
        '|',
      ),
    );

    const cached = await this.cache.get<{
      data: any[];
      meta: { page: number; limit: number; total: number; totalPages: number };
    }>(cacheKey);
    if (cached) return cached;

    const where: any = {};
    if (status) where.verificationStatus = status;
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
        { owner: { email: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const businesses = await this.prisma.business.findMany({
      where,
      relationLoadStrategy: 'join',
      include: {
        owner: { select: { id: true, email: true } },
        _count: { select: { services: true, bookings: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });
    const total = await this.prisma.business.count({ where });

    const result = {
      data: businesses,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };

    await this.cache.set(cacheKey, result, 30);
    return result;
  }

  async getBusinessDetail(id: string) {
    const cacheKey = CacheService.adminBusinessKey(id);
    const cached = await this.cache.get<{ data: any }>(cacheKey);
    if (cached) return cached;

    const business = await this.prisma.business.findUnique({
      where: { id },
      relationLoadStrategy: 'join',
      include: {
        owner: { select: { id: true, email: true } },
        services: true,
        _count: { select: { bookings: true, reviews: true } },
      },
    });

    if (!business) throw new NotFoundException('Business not found');

    const revenueResult = await this.prisma.payment.aggregate({
      where: {
        booking: { businessId: id },
        status: 'COMPLETED',
      },
      _sum: { amount: true },
    });

    const result = {
      data: {
        ...business,
        totalRevenue: revenueResult._sum.amount || 0,
      },
    };

    await this.cache.set(cacheKey, result, 60);
    return result;
  }

  async verifyBusiness(id: string, dto: VerifyBusinessDto, adminId: string) {
    const business = await this.prisma.business.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        ownerId: true,
        verificationStatus: true,
      },
    });
    if (!business) throw new NotFoundException('Business not found');
    if (business.verificationStatus !== 'PENDING') {
      throw new ConflictException('Business is not pending verification');
    }

    const updateData: any = {
      verificationStatus: dto.action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
      verifiedAt: new Date(),
      verifiedBy: adminId,
    };

    if (dto.action === 'APPROVE') {
      updateData.isVerified = true;
      updateData.isActive = true;
    } else {
      updateData.rejectionReason = dto.reason;
    }

    await this.prisma.business.update({ where: { id }, data: updateData });

    await this.audit.write({
      actorId: adminId,
      action:
        dto.action === 'APPROVE' ? 'BUSINESS_APPROVED' : 'BUSINESS_REJECTED',
      entityType: 'BUSINESS',
      entityId: id,
      metadata: { reason: dto.reason },
    });

    await this.cache.del(CacheService.businessKey(id));
    await this.cache.del(CacheService.adminBusinessKey(id));
    await this.cache.del(CacheService.dashboardKey());
    await this.cache.invalidate('admin:businesses:*');
    await this.cache.invalidate('search:*');

    await this.email.send({
      to: business.email,
      subject: `Business ${dto.action === 'APPROVE' ? 'Approved' : 'Rejected'}`,
      html: `<p>Your business "${business.name}" has been ${dto.action === 'APPROVE' ? 'approved' : 'rejected'}.${dto.reason ? ` Reason: ${dto.reason}` : ''}</p>`,
    });

    const approved = dto.action === 'APPROVE';
    const notificationData = {
      businessName: business.name,
      reason: dto.reason,
      action: dto.action,
      reviewedBy: adminId,
    };

    await this.notifySafely(
      approved ? 'business-approved' : 'business-rejected',
      business.ownerId,
      notificationData,
    );
    await this.notifySafely(
      approved ? 'admin-business-approved' : 'admin-business-rejected',
      adminId,
      notificationData,
    );

    await this.syncMongo(
      () =>
        this.mongo!.writeActivityLog({
          actorId: adminId,
          title: approved ? 'Business approved' : 'Business rejected',
          detail: `${business.name} was ${approved ? 'approved' : 'rejected'}.`,
          status: approved ? 'success' : 'warning',
          source: 'businesses',
        }),
      undefined,
    );

    return { data: { id, verificationStatus: updateData.verificationStatus } };
  }

  async deactivateBusiness(id: string, reason?: string, adminId?: string) {
    const business = await this.prisma.business.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, isActive: true },
    });
    if (!business) throw new NotFoundException('Business not found');

    await this.prisma.business.update({
      where: { id },
      data: { isActive: false },
    });

    await this.audit.write({
      actorId: adminId || 'system',
      action: 'BUSINESS_DEACTIVATED',
      entityType: 'BUSINESS',
      entityId: id,
      metadata: { reason },
    });

    await this.cache.del(CacheService.businessKey(id));
    await this.cache.del(CacheService.adminBusinessKey(id));
    await this.cache.del(CacheService.dashboardKey());
    await this.cache.invalidate('admin:businesses:*');
    await this.cache.invalidate('search:*');

    return { data: { id, isActive: false, message: 'Business deactivated' } };
  }

  // ─── Cache Invalidation ─────────────────────────────────────

  private async invalidateUserCaches(id: string, businessId?: string) {
    const invalidations: Promise<void>[] = [
      this.cache.invalidate('admin:users:*'),
      this.cache.del(CacheService.adminUserKey(id)),
      this.cache.del(CacheService.dashboardKey()),
      this.cache.del(CacheService.authUserKey(id)),
    ];

    if (businessId) {
      invalidations.push(
        this.cache.del(CacheService.businessKey(businessId)),
        this.cache.invalidate('search:*'),
      );
    }

    await Promise.all(invalidations);
  }

  // ─── Formatters ─────────────────────────────────────────────

  // ─── Admin notifications ────────────────────────────────────

  async listUnreadNotifications(adminId: string) {
    const notifications =
      (await this.syncMongo(
        () => this.mongo!.listUnreadNotifications(adminId),
        [],
      )) ?? [];

    return {
      data: notifications,
      meta: { unreadCount: notifications.length },
    };
  }

  async markNotificationRead(adminId: string, notificationId: string) {
    const updatedInMongo = await this.syncMongo(
      () => this.mongo!.markNotificationRead(adminId, notificationId),
      false,
    );

    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification && !updatedInMongo) {
      throw new NotFoundException('Notification not found');
    }

    if (notification) {
      if (notification.userId !== adminId) {
        throw new NotFoundException('Notification not found');
      }

      await this.prisma.notification.update({
        where: { id: notificationId },
        data: { status: 'READ' },
      });
    }

    return { message: 'Notification marked as read' };
  }

  async markAllNotificationsRead(adminId: string) {
    await this.prisma.notification.updateMany({
      where: { userId: adminId, status: { not: 'READ' } },
      data: { status: 'READ' },
    });

    const syncedCount = await this.syncMongo(
      () => this.mongo!.markAllNotificationsRead(adminId),
      0,
    );

    return { message: 'All notifications marked as read', count: syncedCount };
  }

  // ─── Activity ledger ────────────────────────────────────────

  async createActivityLog(adminId: string, dto: CreateActivityLogDto) {
    await this.syncMongo(
      () =>
        this.mongo!.writeActivityLog({
          actorId: adminId,
          title: dto.title,
          detail: dto.detail,
          status: dto.status,
          source: dto.source || 'dashboard',
        }),
      undefined,
    );

    return { message: 'Activity logged' };
  }

  async listActivityLogs(query: ListActivityLogsDto = {}) {
    const page = Math.max(1, Math.trunc(query.page ?? 1));
    const limit = Math.max(1, Math.min(Math.trunc(query.limit ?? 25), 100));
    const result = await this.syncMongo(
      () => this.mongo!.listActivityLogs({ ...query, page, limit }),
      { data: [], total: 0 },
    );

    return {
      data: result.data,
      meta: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    };
  }

  private async notifySafely(
    type: NotificationType,
    userId: string | undefined,
    data: Record<string, any>,
  ): Promise<void> {
    if (!this.notifications || !userId) return;

    try {
      await this.notifications.enqueue(type, userId, data, 'IN_APP');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'unknown error';
      this.logger.warn(`Failed to enqueue ${type} notification: ${message}`);
    }
  }

  private async syncMongo<T>(action: () => Promise<T>, fallback: T): Promise<T> {
    if (!this.mongo) return fallback;

    try {
      return await action();
    } catch {
      return fallback;
    }
  }

  private formatUser(user: any) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      customer: user.customer
        ? {
            firstName: user.customer.firstName,
            lastName: user.customer.lastName,
            phone: user.customer.phone,
            vehicleCount: user.customer._count.vehicles,
            bookingCount: user.customer._count.bookings,
          }
        : null,
      business: user.business
        ? {
            name: user.business.name,
            serviceCount: user.business._count.services,
            bookingCount: user.business._count.bookings,
          }
        : null,
    };
  }

  private formatUserDetail(user: any) {
    const base = this.formatUser(user);
    return {
      ...base,
      customer: user.customer
        ? {
            ...base.customer,
            vehicles: user.customer.vehicles,
            recentBookings: user.customer.bookings,
            reviewCount: user.customer._count.reviews,
            favoriteCount: user.customer._count.favorites,
          }
        : null,
      business: user.business
        ? {
            ...base.business,
            services: user.business.services,
            reviewCount: user.business._count.reviews,
          }
        : null,
    };
  }
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}
