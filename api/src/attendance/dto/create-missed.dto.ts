import { IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateMissedDto {
  @IsString()
  studentId!: string;

  @IsDateString()
  missedAt!: string;

  /** Optional planned reposition date at creation time. */
  @IsOptional()
  @IsDateString()
  repositionAt?: string;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
