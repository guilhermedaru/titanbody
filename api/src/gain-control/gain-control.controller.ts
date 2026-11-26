import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { GainControlService } from './gain-control.service';
import { CreateMeasurementDto } from './dto/create-measurement.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/auth.types';

@Controller('gain-control')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GainControlController {
  constructor(private readonly gain: GainControlService) {}

  @Get('status')
  @Roles(Role.root, Role.instructor, Role.student)
  status(
    @CurrentUser() user: AuthUser,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.gain.status(user, tenantId);
  }

  @Get('measurements')
  @Roles(Role.root, Role.instructor, Role.student)
  list(
    @CurrentUser() user: AuthUser,
    @Query('studentId') studentId?: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.gain.list(user, { studentId, tenantId });
  }

  @Post('measurements')
  @Roles(Role.root, Role.instructor)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateMeasurementDto) {
    return this.gain.create(user, dto);
  }

  @Get('compare')
  @Roles(Role.root, Role.instructor, Role.student)
  compare(
    @CurrentUser() user: AuthUser,
    @Query('studentId') studentId: string,
    @Query('fromId') fromId?: string,
    @Query('toId') toId?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.gain.compare(user, {
      studentId,
      fromId,
      toId,
      fromDate,
      toDate,
      tenantId,
    });
  }
}
