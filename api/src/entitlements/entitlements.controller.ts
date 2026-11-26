import { Body, Controller, Get, Patch, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { EntitlementsService } from './entitlements.service';
import { SetModuleDto } from './dto/set-module.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/auth.types';

@Controller('entitlements')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EntitlementsController {
  constructor(private readonly entitlements: EntitlementsService) {}

  @Get('me')
  @Roles(Role.root, Role.instructor, Role.student)
  me(@CurrentUser() user: AuthUser, @Query('tenantId') tenantId?: string) {
    return this.entitlements.mine(user, tenantId);
  }

  @Patch('modules')
  @Roles(Role.root, Role.instructor)
  setModule(@CurrentUser() user: AuthUser, @Body() dto: SetModuleDto) {
    return this.entitlements.setModule(user, dto);
  }
}
