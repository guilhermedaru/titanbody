import { IsObject, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateTemplateDto {
  @IsString()
  @MinLength(2)
  name!: string;

  /** Checklist shape: { items: string[] } or richer schema */
  @IsObject()
  schemaJson!: Record<string, unknown>;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
