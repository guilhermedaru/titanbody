import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { CommercialService } from './commercial.service';
import { InstructorSignupDto } from './dto/signup.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/auth.types';
import { SetActiveDto } from './dto/set-active.dto';

@Controller()
export class CommercialController {
  constructor(private readonly commercial: CommercialService) {}

  @Get('commercial/modules')
  catalog() {
    return this.commercial.catalog();
  }

  @Post('commercial/signup')
  signup(@Body() dto: InstructorSignupDto) {
    return this.commercial.signup(dto);
  }

  @Get('admin/instructors')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.root)
  listInstructors(@CurrentUser() user: AuthUser) {
    return this.commercial.listInstructors(user);
  }

  @Patch('admin/instructors/:id/active')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.root)
  setActive(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: SetActiveDto,
  ) {
    return this.commercial.setInstructorActive(user, id, dto.active);
  }
}
