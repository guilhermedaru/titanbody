import { IsObject, IsOptional, IsString } from 'class-validator';

export class CreateRecordDto {
  @IsString()
  studentId!: string;

  @IsString()
  templateId!: string;

  /** Answers keyed by checklist item / field id */
  @IsObject()
  answersJson!: Record<string, unknown>;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
