import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
} from 'class-validator';
import { PricingType } from '@prisma/client';

export class CreateStudentDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsDateString()
  birthday!: string;

  /** Brazilian CPF digits (11) — validation light for Phase 1 */
  @IsString()
  @Matches(/^\d{11}$/, { message: 'CPF must be 11 digits' })
  cpf!: string;

  @IsEnum(PricingType)
  pricingType!: PricingType;

  @IsNumber()
  @Min(0)
  pricingValue!: number;

  @IsString()
  @MinLength(8)
  phone!: string;

  @IsString()
  @MinLength(8)
  whatsapp!: string;

  @IsString()
  @MinLength(3)
  address!: string;

  @IsString()
  @MinLength(2)
  trainingLocation!: string;

  @IsOptional()
  @IsString()
  tenantId?: string;

  @IsOptional()
  @IsString()
  email?: string;
}
