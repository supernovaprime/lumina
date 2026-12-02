import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryService } from './cloudinary.service';

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload_stream: jest.fn(),
    },
    api: {
      ping: jest.fn(),
    },
  },
}));

describe('CloudinaryService', () => {
  let service: CloudinaryService;
  let config: any;

  beforeEach(async () => {
    config = {
      get: jest.fn((key: string, fallback = '') => {
        const values: Record<string, string> = {
          CLOUDINARY_CLOUD_NAME: 'lumina-test',
          CLOUDINARY_API_KEY: '123456',
          CLOUDINARY_API_SECRET: 'secret',
        };
        return values[key] ?? fallback;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CloudinaryService,
        { provide: ConfigService, useValue: config },
      ],
    }).compile();

    service = module.get<CloudinaryService>(CloudinaryService);
  });

  afterEach(() => jest.clearAllMocks());

  it('reports configured when credentials are present', () => {
    expect(service.isConfigured).toBe(true);
    expect(cloudinary.config).toHaveBeenCalledWith(expect.objectContaining({
      cloud_name: 'lumina-test',
      secure: true,
    }));
  });

  it('prefers individual credentials over a stale CLOUDINARY_URL', async () => {
    config.get.mockImplementation((key: string, fallback = '') => {
      const values: Record<string, string> = {
        CLOUDINARY_CLOUD_NAME: 'lumina-test',
        CLOUDINARY_API_KEY: '123456',
        CLOUDINARY_API_SECRET: 'secret',
        CLOUDINARY_URL: 'cloudinary://123456:wrong-secret@lumina-test',
      };
      return values[key] ?? fallback;
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CloudinaryService,
        { provide: ConfigService, useValue: config },
      ],
    }).compile();

    module.get<CloudinaryService>(CloudinaryService);

    expect(cloudinary.config).toHaveBeenCalledWith(expect.objectContaining({
      cloud_name: 'lumina-test',
      api_key: '123456',
      api_secret: 'secret',
    }));
  });

  it('falls back to CLOUDINARY_URL when individual credentials are missing', async () => {
    config.get.mockImplementation((key: string, fallback = '') => {
      const values: Record<string, string> = {
        CLOUDINARY_URL: 'cloudinary://123456:secret@lumina-test',
      };
      return values[key] ?? fallback;
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CloudinaryService,
        { provide: ConfigService, useValue: config },
      ],
    }).compile();

    const fallbackService = module.get<CloudinaryService>(CloudinaryService);

    expect(fallbackService.isConfigured).toBe(true);
    expect(cloudinary.config).toHaveBeenCalledWith(expect.objectContaining({
      cloud_name: 'lumina-test',
      api_key: '123456',
      api_secret: 'secret',
    }));
  });

  it('pings Cloudinary to verify connectivity', async () => {
    (cloudinary.api.ping as jest.Mock).mockResolvedValue({ status: 'ok' });

    await expect(service.ping()).resolves.toBeUndefined();
    expect(cloudinary.api.ping).toHaveBeenCalled();
  });

  it('uploads an image buffer and returns the secure URL', async () => {
    (cloudinary.uploader.upload_stream as jest.Mock).mockImplementation((_options: any, callback: any) => {
      callback(null, {
        secure_url: 'https://res.cloudinary.com/lumina-test/image/upload/avatar.png',
        public_id: 'lumina/admin-avatars/avatar',
      });
      return { end: jest.fn() };
    });

    const result = await service.uploadImage(
      { buffer: Buffer.from('image') } as any,
      'lumina/admin-avatars',
    );

    expect(result.url).toContain('res.cloudinary.com');
    expect(result.publicId).toBe('lumina/admin-avatars/avatar');
  });

  it('rejects an empty upload', async () => {
    await expect(service.uploadImage({ buffer: Buffer.alloc(0) } as any, 'lumina/admin-avatars'))
      .rejects.toBeInstanceOf(BadRequestException);
  });
});
