import { IsOptional, IsString, MinLength } from 'class-validator';
import { IsGifUrl } from './gif-url.validator';

export class UpdateExerciseDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  muscleGroupId?: string;

  @IsOptional()
  @IsGifUrl()
  gifUrl?: string;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
