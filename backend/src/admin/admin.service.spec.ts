import { Test, TestingModule } from '@nestjs/testing';
import { CloudinaryService } from '../libs/cloudinary/cloudinary.service';
import { AdminService } from './admin.service';
import { PrismaService } from '../libs/prisma/prisma.service';
import { CacheService } from '../libs/cache/cache.service';
import { AuditService } from '../libs/audit/audit.service';
import { EmailService } from '../libs/email/email.service';
import { MongoService } from '../libs/mongo/mongo.service';
import { NotificationService } from '../notification/notification.service';
import { NotFoundException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt');

describe('AdminService', () => {
  let service: AdminService;
  let prisma: any;
  let cache: any;
  let audit: any;
  let email: any;
  let notifications: any;
  let mongo: any;
  let cloudinary: any;

  beforeEach(async () => {
    prisma = {
      booking: {
        count: jest.fn().mockResolvedValue(42),
        updateMany: jest.fn(),
      },
      payment: {
        aggregate: jest.fn().mockResolvedValue({ _sum: { amount: 1250000 } }),
      },
      business: {
        count: jest.fn().mockResolvedValueOnce(87).mockResolvedValueOnce(5),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
      user: {
        count: jest.fn().mockResolvedValue(3240),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
      customer: {
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      refreshToken: { deleteMany: jest.fn() },
      auditLog: { create: jest.fn() },
      $transaction: jest.fn(),
      $queryRaw: jest.fn().mockResolvedValue([
        {
          bookingsToday: 42,
          revenueMTD: 1250000,
          activeBusinesses: 87,
          pendingVerifications: 5,
          totalUsers: 3240,
        },
      ]),
    };

    cache = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
      invalidate: jest.fn().mockResolvedValue(undefined),
      del: jest.fn().mockResolvedValue(undefined),
    };

    audit = {
      write: jest.fn().mockResolvedValue(undefined),
    };

    email = {
      send: jest.fn().mockResolvedValue(undefined),
    };

    notifications = {
      enqueue: jest.fn().mockResolvedValue('notification1'),
    };

    mongo = {
      writeActivityLog: jest.fn().mockResolvedValue(undefined),
    };

    cloudinary = {
      uploadImage: jest.fn().mockResolvedValue({
        url: 'https://res.cloudinary.com/lumina/image/upload/v1/lumina/admin-avatars/admin.png',
        publicId: 'lumina/admin-avatars/admin',
      }),
    };

    (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword123');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService, useValue: prisma },
        { provide: CacheService, useValue: cache },
        { provide: AuditService, useValue: audit },
        { provide: EmailService, useValue: email },
        { provide: NotificationService, useValue: notifications },
        { provide: MongoService, useValue: mongo },
        { provide: CloudinaryService, useValue: cloudinary },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getAdminSettings', () => {
    it('returns default user-level settings when none are stored', async () => {
      prisma.user.findUnique.mockResolvedValue({ settings: null });

      const result = await service.getAdminSettings('admin-1');

      expect(result.data.appearance.theme).toBe('system');
      expect(result.data.dashboard.defaultRange).toBe('30 days');
      expect(result.data.notifications.inApp).toBe(true);
    });

    it('returns stored user-level settings merged with defaults', async () => {
      prisma.user.findUnique.mockResolvedValue({
        settings: { appearance: { theme: 'dark' }, notifications: { sms: false } },
      });

      const result = await service.getAdminSettings('admin-1');

      expect(result.data.appearance).toEqual({ theme: 'dark', density: 'comfortable' });
      expect(result.data.notifications).toEqual({ email: true, sms: false, inApp: true });
    });
  });

  describe('updateAdminSettings', () => {
    it('merges updates and records an audit entry', async () => {
      prisma.user.findUnique.mockResolvedValue({ settings: { localization: { currency: 'GHC' } } });
      prisma.user.update.mockResolvedValue({ id: 'admin-1' });

      const result = await service.updateAdminSettings('admin-1', {
        appearance: { theme: 'dark' },
        dashboard: { pageSize: 50 },
      });

      expect(result.data.appearance.theme).toBe('dark');
      expect(result.data.dashboard.pageSize).toBe(50);
      expect(result.data.localization.currency).toBe('GHC');
      expect(prisma.user.update).toHaveBeenCalledWith(expect.objectContaining({
        where: { id: 'admin-1' },
      }));
      expect(audit.write).toHaveBeenCalledWith(expect.objectContaining({
        action: 'ADMIN_SETTINGS_UPDATED',
      }));
    });
  });

  describe('uploadAdminAvatar', () => {
    it('stores the Cloudinary secure URL on the admin account', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'admin-1' });
      prisma.user.update.mockResolvedValue({
        id: 'admin-1',
        avatar: 'https://res.cloudinary.com/lumina/image/upload/v1/lumina/admin-avatars/admin.png',
      });

      const result = await service.uploadAdminAvatar('admin-1', { buffer: Buffer.from('image') } as any);

      expect(cloudinary.uploadImage).toHaveBeenCalledWith(
        expect.objectContaining({ buffer: expect.any(Buffer) }),
        'lumina/admin-avatars',
      );
      expect(result.data.avatarUrl).toContain('res.cloudinary.com');
      expect(audit.write).toHaveBeenCalledWith(expect.objectContaining({
        action: 'ADMIN_AVATAR_UPLOADED',
      }));
    });
  });

  describe('getDashboardMetrics', () => {
    it('returns cached metrics if available', async () => {
      const cachedMetrics = { bookingsToday: 10, revenueMTD: 500000 };
      cache.get.mockResolvedValue(cachedMetrics);

      const result = await service.getDashboardMetrics();
      expect(result).toEqual(cachedMetrics);
      expect(prisma.$queryRaw).not.toHaveBeenCalled();
    });

    it('queries database and caches on miss', async () => {
      const result = await service.getDashboardMetrics();
      expect(result).toEqual({
        bookingsToday: 42,
        revenueMTD: 1250000,
        activeBusinesses: 87,
        pendingVerifications: 5,
        totalUsers: 3240,
      });
      expect(cache.set).toHaveBeenCalled();
    });

    it('handles zero revenue', async () => {
      prisma.$queryRaw.mockResolvedValue([
        {
          bookingsToday: 0,
          revenueMTD: 0,
          activeBusinesses: 0,
          pendingVerifications: 0,
          totalUsers: 0,
        },
      ]);
      const result = (await service.getDashboardMetrics()) as any;
      expect(result.revenueMTD).toBe(0);
    });
  });

  describe('listUsers', () => {
    it('returns paginated users', async () => {
      prisma.user.findMany.mockResolvedValue([
        {
          id: 'u1',
          email: 'test@test.com',
          role: 'CUSTOMER',
          isActive: true,
          customer: { _count: { vehicles: 2, bookings: 5 } },
          business: null,
        },
      ]);
      prisma.user.count.mockResolvedValue(1);

      const result = await service.listUsers({});
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('filters by role', async () => {
      prisma.user.findMany.mockResolvedValue([]);
      prisma.user.count.mockResolvedValue(0);

      await service.listUsers({ role: 'ADMIN' });
      const call = prisma.user.findMany.mock.calls[0][0];
      expect(call.where.role).toBe('ADMIN');
    });

    it('searches by query', async () => {
      prisma.user.findMany.mockResolvedValue([]);
      prisma.user.count.mockResolvedValue(0);

      await service.listUsers({ q: 'john' });
      const call = prisma.user.findMany.mock.calls[0][0];
      expect(call.where.OR).toBeDefined();
    });
  });

  describe('getUserDetail', () => {
    it('returns user detail', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'test@test.com',
        role: 'CUSTOMER',
        isActive: true,
        customer: {
          firstName: 'John',
          lastName: 'Doe',
          vehicles: [],
          bookings: [],
          _count: { reviews: 2, favorites: 3 },
        },
        business: null,
      });

      const result = await service.getUserDetail('u1');
      expect(result.data.id).toBe('u1');
    });

    it('throws NotFoundException', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.getUserDetail('u999')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('activateUser', () => {
    it('activates inactive user', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', isActive: false });
      prisma.user.update.mockResolvedValue({});

      const result = await service.activateUser('u1');
      expect(result.data.isActive).toBe(true);
    });

    it('throws if user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.activateUser('u999')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws if already active', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', isActive: true });
      await expect(service.activateUser('u1')).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('deactivateUser', () => {
    it('deactivates user with transaction', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        isActive: true,
        email: 'test@test.com',
        customer: { id: 'c1' },
        business: null,
      });
      prisma.$transaction.mockImplementation(async (fn: any) => {
        prisma.user.update.mockResolvedValue({});
        prisma.refreshToken.deleteMany.mockResolvedValue({});
        prisma.booking.updateMany.mockResolvedValue({ count: 3 });
        prisma.auditLog.create.mockResolvedValue({});
        return fn(prisma);
      });

      const result = await service.deactivateUser('u1', 'Violation');
      expect(result.data.isActive).toBe(false);
      expect(result.data.bookingsCancelled).toBe(3);
      expect(email.send).toHaveBeenCalled();
    });

    it('throws if user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.deactivateUser('u999')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws if already inactive', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        isActive: false,
        customer: null,
        business: null,
      });
      await expect(service.deactivateUser('u1')).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('listBusinesses', () => {
    it('returns paginated businesses', async () => {
      prisma.business.findMany.mockResolvedValue([
        {
          id: 'b1',
          name: 'Wash Co',
          owner: { id: 'u1', email: 'o@test.com' },
          _count: { services: 3, bookings: 10 },
        },
      ]);
      prisma.business.count.mockResolvedValue(1);

      const result = await service.listBusinesses({});
      expect(result.data).toHaveLength(1);
    });

    it('filters by status', async () => {
      prisma.business.findMany.mockResolvedValue([]);
      prisma.business.count.mockResolvedValue(0);

      await service.listBusinesses({ status: 'APPROVED' });
      const call = prisma.business.findMany.mock.calls[0][0];
      expect(call.where.verificationStatus).toBe('APPROVED');
    });
  });

  describe('getBusinessDetail', () => {
    it('returns business with revenue', async () => {
      prisma.business.findUnique.mockResolvedValue({
        id: 'b1',
        name: 'Wash Co',
        owner: { id: 'u1', email: 'o@test.com' },
        services: [],
        _count: { bookings: 10, reviews: 5 },
      });
      prisma.payment.aggregate.mockResolvedValue({ _sum: { amount: 5000 } });

      const result = await service.getBusinessDetail('b1');
      expect(result.data.totalRevenue).toBe(5000);
    });

    it('throws if not found', async () => {
      prisma.business.findUnique.mockResolvedValue(null);
      await expect(service.getBusinessDetail('b999')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('verifyBusiness', () => {
    it('approves business', async () => {
      prisma.business.findUnique.mockResolvedValue({
        id: 'b1',
        verificationStatus: 'PENDING',
        email: 'b@test.com',
        name: 'Wash',
        ownerId: 'owner1',
      });
      prisma.business.update.mockResolvedValue({});

      const result = await service.verifyBusiness(
        'b1',
        { action: 'APPROVE' },
        'admin1',
      );
      expect(result.data.verificationStatus).toBe('APPROVED');
      expect(prisma.business.update).toHaveBeenCalledWith({
        where: { id: 'b1' },
        data: expect.objectContaining({ isVerified: true, isActive: true }),
      });
      expect(audit.write).toHaveBeenCalled();
      expect(cache.invalidate).toHaveBeenCalled();
      expect(email.send).toHaveBeenCalled();
      expect(notifications.enqueue).toHaveBeenCalledWith(
        'business-approved',
        'owner1',
        expect.objectContaining({ businessName: 'Wash', action: 'APPROVE' }),
        'IN_APP',
      );
      expect(notifications.enqueue).toHaveBeenCalledWith(
        'admin-business-approved',
        'admin1',
        expect.objectContaining({ businessName: 'Wash', action: 'APPROVE' }),
        'IN_APP',
      );
      expect(mongo.writeActivityLog).toHaveBeenCalled();
    });

    it('rejects business with reason', async () => {
      prisma.business.findUnique.mockResolvedValue({
        id: 'b1',
        verificationStatus: 'PENDING',
        email: 'b@test.com',
        name: 'Wash',
        ownerId: 'owner1',
      });
      prisma.business.update.mockResolvedValue({});

      const result = await service.verifyBusiness(
        'b1',
        { action: 'REJECT', reason: 'Incomplete docs' },
        'admin1',
      );
      expect(result.data.verificationStatus).toBe('REJECTED');
      expect(notifications.enqueue).toHaveBeenCalledWith(
        'business-rejected',
        'owner1',
        expect.objectContaining({ businessName: 'Wash', reason: 'Incomplete docs' }),
        'IN_APP',
      );
      expect(notifications.enqueue).toHaveBeenCalledWith(
        'admin-business-rejected',
        'admin1',
        expect.objectContaining({ businessName: 'Wash', reason: 'Incomplete docs' }),
        'IN_APP',
      );
    });

    it('throws if not pending', async () => {
      prisma.business.findUnique.mockResolvedValue({
        id: 'b1',
        verificationStatus: 'APPROVED',
      });
      await expect(
        service.verifyBusiness('b1', { action: 'APPROVE' }, 'admin1'),
      ).rejects.toThrow(ConflictException);
    });

    it('throws if not found', async () => {
      prisma.business.findUnique.mockResolvedValue(null);
      await expect(
        service.verifyBusiness('b999', { action: 'APPROVE' }, 'admin1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('deactivateBusiness', () => {
    it('deactivates business', async () => {
      prisma.business.findUnique.mockResolvedValue({ id: 'b1' });
      prisma.business.update.mockResolvedValue({});

      const result = await service.deactivateBusiness(
        'b1',
        'Violating terms',
        'admin1',
      );
      expect(result.data.isActive).toBe(false);
      expect(audit.write).toHaveBeenCalled();
    });

    it('throws if not found', async () => {
      prisma.business.findUnique.mockResolvedValue(null);
      await expect(service.deactivateBusiness('b999')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('createUser', () => {
    it('creates a customer user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'u1',
        email: 'new@test.com',
        role: 'CUSTOMER',
        isActive: true,
        createdAt: new Date(),
      });
      prisma.customer.create.mockResolvedValue({});
      prisma.auditLog.create.mockResolvedValue({});
      prisma.$transaction.mockImplementation(async (fn: any) => fn(prisma));

      const result = await service.createUser(
        {
          email: 'new@test.com',
          password: 'Password123',
          firstName: 'John',
          lastName: 'Doe',
          phone: '+233200000000',
          role: 'CUSTOMER',
        },
        'admin1'
      );

      expect(result.data.email).toBe('new@test.com');
      expect(result.data.role).toBe('CUSTOMER');
      expect(result.data.message).toBe('User created successfully');
      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'new@test.com',
            passwordHash: 'hashedPassword123',
            role: 'CUSTOMER',
            isActive: true,
          }),
        })
      );
      expect(prisma.customer.create).toHaveBeenCalled();
      expect(prisma.business.create).not.toHaveBeenCalled();
      expect(prisma.auditLog.create).toHaveBeenCalled();
    });

    it('creates a business user with pending business', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'u2',
        email: 'business@test.com',
        role: 'BUSINESS',
        isActive: true,
        createdAt: new Date(),
      });
      prisma.business.create.mockResolvedValue({});
      prisma.$transaction.mockImplementation(async (fn: any) => fn(prisma));

      const result = await service.createUser(
        {
          email: 'business@test.com',
          password: 'Password123',
          firstName: 'Jane',
          lastName: 'Smith',
          phone: '+233201111111',
          role: 'BUSINESS',
        },
        'admin1'
      );

      expect(result.data.role).toBe('BUSINESS');
      expect(prisma.business.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ownerId: 'u2',
            email: 'business@test.com',
            verificationStatus: 'PENDING',
          }),
        })
      );
      expect(prisma.customer.create).not.toHaveBeenCalled();
      expect(mongo.writeActivityLog).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'admin1',
          title: 'Business account created',
          status: 'success',
          source: 'accounts',
        }),
      );
    });

    it('throws ConflictException if email exists', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'existing' });

      await expect(
        service.createUser(
          {
            email: 'existing@test.com',
            password: 'Password123',
            firstName: 'John',
            lastName: 'Doe',
            role: 'CUSTOMER',
          },
          'admin1'
        )
      ).rejects.toThrow(ConflictException);
    });

    it('hashes password with bcrypt', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'u3',
        email: 'hash@test.com',
        role: 'CUSTOMER',
        isActive: true,
        createdAt: new Date(),
      });
      prisma.customer.create.mockResolvedValue({});
      prisma.$transaction.mockImplementation(async (fn: any) => fn(prisma));

      await service.createUser(
        {
          email: 'hash@test.com',
          password: 'MySecret123',
          firstName: 'Test',
          lastName: 'User',
          role: 'CUSTOMER',
        },
        'admin1'
      );

      expect(bcrypt.hash).toHaveBeenCalledWith('MySecret123', 12);
    });
  });

  describe('updateUser', () => {
    it('updates customer user fields', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'test@test.com',
        role: 'CUSTOMER',
        isActive: true,
        customer: { id: 'c1', firstName: 'Old', lastName: 'Name', phone: '123' },
        business: null,
      });
      prisma.user.update.mockResolvedValue({});
      prisma.customer.update.mockResolvedValue({});
      prisma.auditLog.create.mockResolvedValue({});
      prisma.$transaction.mockImplementation(async (fn: any) => fn(prisma));

      const result = await service.updateUser(
        'u1',
        {
          firstName: 'New',
          lastName: 'Name',
          phone: '+233200000000',
        },
        'admin1'
      );

      expect(result.data.firstName).toBe('New');
      expect(result.data.lastName).toBe('Name');
      expect(result.data.message).toBe('User updated successfully');
      expect(prisma.user.update).toHaveBeenCalled();
      expect(prisma.customer.update).toHaveBeenCalled();
      expect(prisma.business.create).not.toHaveBeenCalled();
    });

    it('updates user role from CUSTOMER to BUSINESS', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'test@test.com',
        role: 'CUSTOMER',
        isActive: true,
        customer: { id: 'c1', firstName: 'John', lastName: 'Doe', phone: '123' },
        business: null,
      });
      prisma.user.update.mockResolvedValue({});
      prisma.customer.delete.mockResolvedValue({});
      prisma.business.create.mockResolvedValue({});
      prisma.auditLog.create.mockResolvedValue({});
      prisma.$transaction.mockImplementation(async (fn: any) => fn(prisma));

      const result = await service.updateUser(
        'u1',
        {
          role: 'BUSINESS',
          firstName: 'John',
          lastName: 'Doe',
        },
        'admin1'
      );

      expect(result.data.role).toBe('BUSINESS');
      expect(prisma.business.create).toHaveBeenCalled();
      expect(prisma.customer.delete).toHaveBeenCalled();
    });

    it('updates user role from BUSINESS to CUSTOMER', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u2',
        email: 'biz@test.com',
        role: 'BUSINESS',
        isActive: true,
        customer: null,
        business: { id: 'b1', name: 'Biz Name', phone: '123' },
      });
      prisma.user.update.mockResolvedValue({});
      prisma.business.delete.mockResolvedValue({});
      prisma.customer.create.mockResolvedValue({});
      prisma.auditLog.create.mockResolvedValue({});
      prisma.$transaction.mockImplementation(async (fn: any) => fn(prisma));

      const result = await service.updateUser(
        'u2',
        {
          role: 'CUSTOMER',
          firstName: 'Jane',
          lastName: 'Smith',
        },
        'admin1'
      );

      expect(result.data.role).toBe('CUSTOMER');
      expect(prisma.customer.create).toHaveBeenCalled();
      expect(prisma.business.delete).toHaveBeenCalled();
    });

    it('updates user role to ADMIN', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u3',
        email: 'admin@test.com',
        role: 'CUSTOMER',
        isActive: true,
        customer: { id: 'c3', firstName: 'Admin', lastName: 'User', phone: '123' },
        business: null,
      });
      prisma.user.update.mockResolvedValue({});
      prisma.customer.delete.mockResolvedValue({});
      prisma.auditLog.create.mockResolvedValue({});
      prisma.$transaction.mockImplementation(async (fn: any) => fn(prisma));

      const result = await service.updateUser(
        'u3',
        {
          role: 'ADMIN',
        },
        'admin1'
      );

      expect(result.data.role).toBe('ADMIN');
      expect(prisma.customer.delete).toHaveBeenCalled();
      expect(prisma.business.delete).not.toHaveBeenCalled();
    });

    it('updates isActive status', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u4',
        email: 'active@test.com',
        role: 'CUSTOMER',
        isActive: false,
        customer: { id: 'c4', firstName: 'Active', lastName: 'User', phone: '123' },
        business: null,
      });
      prisma.user.update.mockResolvedValue({});
      prisma.customer.update.mockResolvedValue({});
      prisma.auditLog.create.mockResolvedValue({});
      prisma.$transaction.mockImplementation(async (fn: any) => fn(prisma));

      const result = await service.updateUser(
        'u4',
        {
          isActive: true,
        },
        'admin1'
      );

      expect(result.data.isActive).toBe(true);
    });

    it('throws NotFoundException if user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.updateUser('u999', { firstName: 'Test' }, 'admin1')
      ).rejects.toThrow(NotFoundException);
    });

    it('returns no changes message if no fields provided', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'test@test.com',
        role: 'CUSTOMER',
        isActive: true,
        customer: { id: 'c1', firstName: 'John', lastName: 'Doe', phone: '123' },
        business: null,
      });

      const result = await service.updateUser('u1', {}, 'admin1');

      expect(result.data.message).toBe('No changes made');
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('updates business phone when user has business', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u5',
        email: 'biz@test.com',
        role: 'BUSINESS',
        isActive: true,
        customer: null,
        business: { id: 'b5', name: 'Biz Name', phone: '123' },
      });
      prisma.user.update.mockResolvedValue({});
      prisma.business.update.mockResolvedValue({});
      prisma.auditLog.create.mockResolvedValue({});
      prisma.$transaction.mockImplementation(async (fn: any) => fn(prisma));

      await service.updateUser(
        'u5',
        {
          phone: '+233500000000',
        },
        'admin1'
      );

      expect(prisma.business.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'b5' },
          data: expect.objectContaining({ phone: '+233500000000' }),
        })
      );
    });
  });
});
