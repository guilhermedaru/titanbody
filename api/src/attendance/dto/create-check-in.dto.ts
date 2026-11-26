import {
  IsBoolean,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateCheckInDto {
  @IsString()
  studentId!: string;

  @IsOptional()
  @IsDateString()
  checkedInAt?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  /** When true and missedClassId set, marks this check-in as a reposition. */
  @IsOptional()
  @IsBoolean()
  isReposition?: boolean;

  @IsOptional()
  @IsString()
  missedClassId?: string;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
