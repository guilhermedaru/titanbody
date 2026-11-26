import { PricingType } from '@prisma/client';

/** Only this pricing type allows miss → reposition flows. */
export function allowsReposition(pricingType: PricingType): boolean {
  return pricingType === PricingType.hourly_with_reposition;
}
