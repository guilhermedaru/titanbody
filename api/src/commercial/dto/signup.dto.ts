import {
  ArrayUnique,
  IsArray,
  IsEmail,
  IsEnum,
  IsString,
  MinLength,
} from 'class-validator';
import { ModuleKey } from '@prisma/client';

export class InstructorSignupDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  /** Modules selected on the hotpage before signup. `basic` is always included. */
  @IsArray()
  @ArrayUnique()
  @IsEnum(ModuleKey, { each: true })
  modules!: ModuleKey[];
}
