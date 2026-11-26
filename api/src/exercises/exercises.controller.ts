import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ExercisesService } from './exercises.service';
import { CreateExerciseDto } from './dto/create-exercise.dto';
import { UpdateExerciseDto } from './dto/update-exercise.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/auth.types';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class ExercisesController {
  constructor(private readonly exercises: ExercisesService) {}

  @Get('muscle-groups')
  @Roles(Role.root, Role.instructor, Role.student)
  muscleGroups() {
    return this.exercises.listMuscleGroups();
  }

  @Get('exercises')
  @Roles(Role.root, Role.instructor, Role.student)
  list(
    @CurrentUser() user: AuthUser,
    @Query('scope') scope?: 'global' | 'custom' | 'all',
    @Query('muscleGroupL1') muscleGroupL1?: string,
    @Query('muscleGroupL2') muscleGroupL2?: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.exercises.list(user, {
      scope,
      muscleGroupL1,
      muscleGroupL2,
      tenantId,
    });
  }

  @Post('exercises')
  @Roles(Role.root, Role.instructor)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateExerciseDto) {
    return this.exercises.createCustom(user, dto);
  }

  @Patch('exercises/:id')
  @Roles(Role.root, Role.instructor)
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateExerciseDto,
  ) {
    return this.exercises.update(user, id, dto);
  }

  @Delete('exercises/:id')
  @Roles(Role.root, Role.instructor)
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.exercises.remove(user, id, tenantId);
  }
}
