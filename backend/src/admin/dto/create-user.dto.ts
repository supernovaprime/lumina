import {
  IsEmail,
  IsString,
  IsOptional,
  IsIn,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

export class CreateUserDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email!: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'Password must contain at least one uppercase letter, one lowercase letter, and one number',
  })
  password!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  firstName!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  lastName!: string;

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
  role?: 'CUSTOMER' | 'BUSINESS' | 'ADMIN' = 'CUSTOMER';
}