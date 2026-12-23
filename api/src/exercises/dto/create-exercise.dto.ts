import { IsOptional, IsString, MinLength } from 'class-validator';
import { IsGifUrl } from './gif-url.validator';

export class CreateExerciseDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @MinLength(2)
  description!: string;

  @IsString()
  muscleGroupId!: string;

  @IsOptional()
  @IsGifUrl()
  gifUrl?: string;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
