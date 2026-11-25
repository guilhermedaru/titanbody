import { IsOptional, IsString, IsUrl, MinLength } from 'class-validator';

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
  @IsUrl()
  gifUrl?: string;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
