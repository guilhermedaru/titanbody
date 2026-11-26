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
import { ProgramsService } from './programs.service';
import { CreateProgramDto } from './dto/create-program.dto';
import { UpdateProgramDto } from './dto/update-program.dto';
import { CompleteListDto } from './dto/complete-list.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/auth.types';

@Controller('programs')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProgramsController {
  constructor(private readonly programs: ProgramsService) {}

  @Post()
  @Roles(Role.instructor, Role.root)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateProgramDto) {
    return this.programs.create(user, dto);
  }

  @Get()
  @Roles(Role.instructor, Role.root, Role.student)
  findAll(
    @CurrentUser() user: AuthUser,
    @Query('studentId') studentId?: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.programs.findAll(user, { studentId, tenantId });
  }

  @Get('due-alerts')
  @Roles(Role.instructor, Role.root)
  dueAlerts(
    @CurrentUser() user: AuthUser,
    @Query('tenantId') tenantId?: string,
    @Query('notify') notify?: string,
  ) {
    return this.programs.dueAlerts(user, tenantId, notify === 'true');
  }

  @Get(':id')
  @Roles(Role.instructor, Role.root, Role.student)
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.programs.findOne(user, id, tenantId);
  }

  @Patch(':id')
  @Roles(Role.instructor, Role.root)
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateProgramDto,
  ) {
    return this.programs.update(user, id, dto);
  }

  @Delete(':id')
  @Roles(Role.instructor, Role.root)
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.programs.remove(user, id, tenantId);
  }

  @Post('lists/:listId/complete')
  @Roles(Role.instructor, Role.root, Role.student)
  completeList(
    @CurrentUser() user: AuthUser,
    @Param('listId') listId: string,
    @Body() dto: CompleteListDto,
  ) {
    return this.programs.completeList(user, listId, dto.note);
  }
}
