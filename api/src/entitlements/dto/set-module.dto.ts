import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { ModuleKey } from '@prisma/client';

export class SetModuleDto {
  @IsEnum(ModuleKey)
  module!: ModuleKey;

  @IsBoolean()
  active!: boolean;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
