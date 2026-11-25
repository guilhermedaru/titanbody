import { IsDateString, IsOptional, IsString } from 'class-validator';

export class ScheduleRepositionDto {
  @IsDateString()
  repositionAt!: string;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
