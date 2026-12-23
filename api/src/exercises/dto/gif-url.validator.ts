import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { isAllowedGifUrl } from '../exercise-media';

@ValidatorConstraint({ name: 'gifUrl', async: false })
export class GifUrlConstraint implements ValidatorConstraintInterface {
  validate(value: unknown) {
    if (value === undefined || value === null || value === '') return true;
    return typeof value === 'string' && isAllowedGifUrl(value);
  }

  defaultMessage() {
    return 'gifUrl must be an http(s) URL or a local /uploads/ path';
  }
}

export function IsGifUrl(options?: ValidationOptions) {
  return (object: object, propertyName: string) => {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options,
      validator: GifUrlConstraint,
    });
  };
}
