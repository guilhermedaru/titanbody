import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { PricingType } from '@prisma/client';

export class UpdatePricingDto {
  @IsEnum(PricingType)
  pricingType!: PricingType;

  @IsNumber()
  @Min(0)
  pricingValue!: number;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
