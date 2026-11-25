import { IsOptional, IsString } from 'class-validator';

export class CompleteListDto {
  @IsOptional()
  @IsString()
  note?: string;
}
