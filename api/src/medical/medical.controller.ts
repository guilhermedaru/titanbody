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
import { MedicalService } from './medical.service';
import { CreateTemplateDto } from './dto/create-template.dto';
import { UpdateTemplateDto } from './dto/update-template.dto';
import { CreateRecordDto } from './dto/create-record.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/auth.types';

@Controller('medical')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MedicalController {
  constructor(private readonly medical: MedicalService) {}

  @Get('templates')
  @Roles(Role.root, Role.instructor, Role.student)
  listTemplates(
    @CurrentUser() user: AuthUser,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.medical.listTemplates(user, tenantId);
  }

  @Post('templates')
  @Roles(Role.root, Role.instructor)
  createTemplate(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateTemplateDto,
  ) {
    return this.medical.createTemplate(user, dto);
  }

  @Patch('templates/:id')
  @Roles(Role.root, Role.instructor)
  updateTemplate(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateTemplateDto,
  ) {
    return this.medical.updateTemplate(user, id, dto);
  }

  @Delete('templates/:id')
  @Roles(Role.root, Role.instructor)
  deleteTemplate(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.medical.deleteTemplate(user, id, tenantId);
  }

  @Get('records')
  @Roles(Role.root, Role.instructor, Role.student)
  listRecords(
    @CurrentUser() user: AuthUser,
    @Query('studentId') studentId?: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.medical.listRecords(user, { studentId, tenantId });
  }

  @Post('records')
  @Roles(Role.root, Role.instructor)
  createRecord(@CurrentUser() user: AuthUser, @Body() dto: CreateRecordDto) {
    return this.medical.createRecord(user, dto);
  }

  @Get('records/:id')
  @Roles(Role.root, Role.instructor, Role.student)
  getRecord(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.medical.getRecord(user, id, tenantId);
  }
}
