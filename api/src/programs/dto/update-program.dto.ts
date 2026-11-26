import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { DurationUnit } from '@prisma/client';
import { ProgramListDto } from './create-program.dto';

export class UpdateProgramDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsEnum(DurationUnit)
  durationUnit?: DurationUnit;

  @IsOptional()
  @IsInt()
  @Min(1)
  durationValue?: number;

  @IsOptional()
  @IsString()
  dueDate?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  /** When provided, replaces all lists/items (completions on old lists are removed). */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProgramListDto)
  lists?: ProgramListDto[];

  @IsOptional()
  @IsString()
  tenantId?: string;
}
