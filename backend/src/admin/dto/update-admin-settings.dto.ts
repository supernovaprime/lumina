import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class AdminAppearanceSettingsDto {
  @IsOptional()
  @IsIn(['system', 'light', 'dark'])
  theme?: 'system' | 'light' | 'dark';

  @IsOptional()
  @IsIn(['comfortable', 'compact'])
  density?: 'comfortable' | 'compact';
}

export class AdminDashboardSettingsDto {
  @IsOptional()
  @IsIn(['7 days', '30 days', '90 days'])
  defaultRange?: '7 days' | '30 days' | '90 days';

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(100)
  pageSize?: number;
}

export class AdminLocalizationSettingsDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @IsOptional()
  @IsIn(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'])
  dateFormat?: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

  @IsOptional()
  @IsIn(['GHC', 'USD'])
  currency?: 'GHC' | 'USD';
}

export class AdminNotificationSettingsDto {
  @IsOptional()
  @IsBoolean()
  email?: boolean;

  @IsOptional()
  @IsBoolean()
  sms?: boolean;

  @IsOptional()
  @IsBoolean()
  inApp?: boolean;
}

export class AdminPrivacySettingsDto {
  @IsOptional()
  @IsBoolean()
  showProfileToCustomers?: boolean;

  @IsOptional()
  @IsBoolean()
  showProfileToBusinesses?: boolean;
}

export class UpdateAdminSettingsDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => AdminAppearanceSettingsDto)
  appearance?: AdminAppearanceSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => AdminDashboardSettingsDto)
  dashboard?: AdminDashboardSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => AdminLocalizationSettingsDto)
  localization?: AdminLocalizationSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => AdminNotificationSettingsDto)
  notifications?: AdminNotificationSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => AdminPrivacySettingsDto)
  privacy?: AdminPrivacySettingsDto;
}
