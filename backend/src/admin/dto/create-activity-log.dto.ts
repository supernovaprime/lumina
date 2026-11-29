import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateActivityLogDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  detail!: string;

  @IsIn(['success', 'failed', 'warning', 'info'])
  status!: 'success' | 'failed' | 'warning' | 'info';

  @IsOptional()
  @IsString()
  @MaxLength(80)
  source?: string;
}
