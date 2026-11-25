import { IsOptional, IsString, IsUrl, MinLength } from 'class-validator';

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
  @IsUrl()
  gifUrl?: string;

  @IsOptional()
  @IsString()
  tenantId?: string;
}
