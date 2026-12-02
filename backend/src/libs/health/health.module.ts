import { Module, Global } from '@nestjs/common';
import { HealthService } from './health.service';
import { HealthController } from './health.controller';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';

@Global()
@Module({
  imports: [CloudinaryModule],
  controllers: [HealthController],
  providers: [HealthService],
  exports: [HealthService],
})
export class HealthModule {}
