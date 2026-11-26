import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { AttendanceService } from './attendance.service';
import { CreateCheckInDto } from './dto/create-check-in.dto';
import { CreateMissedDto } from './dto/create-missed.dto';
import { ScheduleRepositionDto } from './dto/schedule-reposition.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/auth.types';

@Controller('attendance')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get('check-ins')
  @Roles(Role.instructor, Role.root, Role.student)
  listCheckIns(
    @CurrentUser() user: AuthUser,
    @Query('studentId') studentId?: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.attendance.listCheckIns(user, { studentId, tenantId });
  }

  @Post('check-ins')
  @Roles(Role.instructor, Role.root)
  checkIn(@CurrentUser() user: AuthUser, @Body() dto: CreateCheckInDto) {
    return this.attendance.checkIn(user, dto);
  }

  @Get('missed')
  @Roles(Role.instructor, Role.root, Role.student)
  listMissed(
    @CurrentUser() user: AuthUser,
    @Query('studentId') studentId?: string,
    @Query('tenantId') tenantId?: string,
    @Query('openOnly') openOnly?: string,
  ) {
    return this.attendance.listMissed(user, {
      studentId,
      tenantId,
      openOnly: openOnly === 'true',
    });
  }

  @Post('missed')
  @Roles(Role.instructor, Role.root)
  flagMissed(@CurrentUser() user: AuthUser, @Body() dto: CreateMissedDto) {
    return this.attendance.flagMissed(user, dto);
  }

  @Get('pending-repositions')
  @Roles(Role.instructor, Role.root)
  pending(
    @CurrentUser() user: AuthUser,
    @Query('studentId') studentId: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.attendance.pendingRepositions(user, studentId, tenantId);
  }

  @Patch('missed/:id/schedule-reposition')
  @Roles(Role.instructor, Role.root)
  schedule(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: ScheduleRepositionDto,
  ) {
    return this.attendance.scheduleReposition(user, id, dto);
  }
}
