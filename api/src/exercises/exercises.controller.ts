import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { memoryStorage } from 'multer';
import { ExercisesService } from './exercises.service';
import { CreateExerciseDto } from './dto/create-exercise.dto';
import { UpdateExerciseDto } from './dto/update-exercise.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/auth.types';
import { UPLOAD_MAX_BYTES } from './exercise-media';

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

  @Get('exercises/:id')
  @Roles(Role.root, Role.instructor, Role.student)
  getOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.exercises.findOne(user, id);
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

  @Post('exercises/:id/media')
  @Roles(Role.root, Role.instructor)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: UPLOAD_MAX_BYTES },
    }),
  )
  uploadMedia(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.exercises.uploadMedia(user, id, file, tenantId);
  }

  @Delete('exercises/:id/media')
  @Roles(Role.root, Role.instructor)
  clearMedia(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.exercises.clearMedia(user, id, tenantId);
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
