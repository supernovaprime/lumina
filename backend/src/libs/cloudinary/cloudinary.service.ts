import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';

export type CloudinaryUploadResult = {
  url: string;
  publicId: string;
};

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);
  private readonly configured: boolean;

  constructor(private readonly config: ConfigService) {
    const cloudinaryUrl = this.config.get<string>('CLOUDINARY_URL', process.env.CLOUDINARY_URL ?? '').trim();
    let cloudName = this.config.get<string>('CLOUDINARY_CLOUD_NAME', '').trim();
    let apiKey = this.config.get<string>('CLOUDINARY_API_KEY', '').trim();
    let apiSecret = this.config.get<string>('CLOUDINARY_API_SECRET', '').trim();

    if (!cloudName || !apiKey || !apiSecret) {
      if (cloudinaryUrl && !cloudinaryUrl.startsWith('[YOUR-')) {
        try {
          const parsed = new URL(cloudinaryUrl);
          cloudName = decodeURIComponent(parsed.hostname);
          apiKey = decodeURIComponent(parsed.username);
          apiSecret = decodeURIComponent(parsed.password);
        } catch {
          this.logger.warn('CLOUDINARY_URL is invalid; falling back to individual variables');
        }
      }
    }

    cloudinary.config({
      cloud_name: cloudName || undefined,
      api_key: apiKey || undefined,
      api_secret: apiSecret || undefined,
      secure: true,
    });

    this.configured = Boolean(cloudName && apiKey && apiSecret);
    if (!this.configured) {
      this.logger.warn('Cloudinary is not configured — profile image uploads will be unavailable');
    }
  }

  get isConfigured(): boolean {
    return this.configured;
  }

  async ping(timeoutMs = 3000): Promise<void> {
    if (!this.configured) {
      throw new Error('Cloudinary is not configured');
    }

    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        cloudinary.api.ping(),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(
            () => reject(new Error(`Cloudinary ping timed out after ${timeoutMs}ms`)),
            timeoutMs,
          );
        }),
      ]);
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }

  async uploadImage(file: Express.Multer.File, folder: string): Promise<CloudinaryUploadResult> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Choose an image to upload');
    }
    if (!this.configured) {
      throw new BadRequestException('Profile image uploads are not configured');
    }

    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'image', overwrite: true },
        (error, result) => {
          if (error || !result?.secure_url) {
            reject(new BadRequestException(error?.message || 'Image upload failed'));
            return;
          }
          resolve({ url: result.secure_url, publicId: result.public_id });
        },
      );
      stream.end(file.buffer);
    });
  }
}
