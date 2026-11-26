import { Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/auth.types';
import { requireTenantId } from '../auth/tenant.util';

@Injectable()
export class EntitlementsService {
  constructor(private readonly prisma: PrismaService) {}

  async mine(user: AuthUser, tenantIdQuery?: string) {
    let tenantId: string | null = null;
    if (user.role === Role.student) {
      const student = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      if (!student) {
        throw new NotFoundException('Student profile not found');
      }
      tenantId = student.tenantId;
    } else if (user.role === Role.instructor) {
      tenantId = requireTenantId(user, tenantIdQuery);
    } else {
      tenantId = tenantIdQuery ?? user.tenantId;
      if (!tenantId) {
        return {
          tenantId: null,
          modules: { basic: true, gain_control: true },
        };
      }
    }

    const rows = await this.prisma.entitlement.findMany({
      where: { tenantId },
    });
    const modules = {
      basic: true,
      gain_control: false,
    };
    for (const row of rows) {
      if (row.module === 'basic') modules.basic = row.active;
      if (row.module === 'gain_control') modules.gain_control = row.active;
    }
    return { tenantId, modules };
  }
}
