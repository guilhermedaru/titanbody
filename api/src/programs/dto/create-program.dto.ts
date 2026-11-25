import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { DurationUnit } from '@prisma/client';

export class ProgramItemDto {
  @IsString()
  exerciseId!: string;

  @IsInt()
  @Min(1)
  series!: number;

  @IsString()
  @MinLength(1)
  reps!: string;

  @IsOptional()
  @IsString()
  comment?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class ProgramListDto {
  @IsString()
  @MinLength(1)
  label!: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProgramItemDto)
  items!: ProgramItemDto[];
}

export class CreateProgramDto {
  @IsString()
  studentId!: string;

  @IsString()
  @MinLength(2)
  name!: string;

  @IsEnum(DurationUnit)
  durationUnit!: DurationUnit;

  @IsInt()
  @Min(1)
  durationValue!: number;

  @IsOptional()
  @IsString()
  dueDate?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProgramListDto)
  lists!: ProgramListDto[];

  @IsOptional()
  @IsString()
  tenantId?: string;
}
