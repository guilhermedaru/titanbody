import { IsDateString, IsObject, IsOptional, IsString } from 'class-validator';

export class CreateMeasurementDto {
  @IsString()
  studentId!: string;

  @IsOptional()
  @IsDateString()
  recordedAt?: string;

  /** Numeric metrics map, e.g. { weightKg, leftArmCm, waistCm, ... } */
  @IsObject()
  metrics!: Record<string, number>;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
