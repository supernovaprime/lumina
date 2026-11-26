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

  @IsIn(['success', 'failed'])
  status!: 'success' | 'failed';

  @IsOptional()
  @IsString()
  @MaxLength(80)
  source?: string;
}
