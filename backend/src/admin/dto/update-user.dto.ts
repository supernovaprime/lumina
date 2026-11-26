import {
  IsOptional,
  IsString,
  IsIn,
  MinLength,
  MaxLength,
  IsBoolean,
  Matches,
} from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  lastName?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[\d\s+\-()]{10,}$/, {
    message: 'Please provide a valid phone number (minimum 10 digits)',
  })
  phone?: string;

  @IsOptional()
  @IsIn(['CUSTOMER', 'BUSINESS', 'ADMIN'], {
    message: 'Role must be CUSTOMER, BUSINESS, or ADMIN',
  })
  role?: 'CUSTOMER' | 'BUSINESS' | 'ADMIN';

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}