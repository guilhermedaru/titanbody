import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthUser } from './auth.types';

/** Resolve effective tenant. Root may pass tenantId query/body; instructors are locked to theirs. */
export function requireTenantId(
  user: AuthUser,
  explicitTenantId?: string | null,
): string {
  if (user.role === Role.root) {
    const tenantId = explicitTenantId ?? user.tenantId;
    if (!tenantId) {
      throw new ForbiddenException(
        'Root must specify tenantId for tenant-scoped operations',
      );
    }
    return tenantId;
  }

  if (user.role === Role.instructor) {
    if (!user.tenantId) {
      throw new ForbiddenException('Instructor has no tenant');
    }
    if (explicitTenantId && explicitTenantId !== user.tenantId) {
      throw new ForbiddenException('Cannot access another tenant');
    }
    return user.tenantId;
  }

  if (user.role === Role.student) {
    if (!user.tenantId) {
      throw new ForbiddenException('Student has no tenant');
    }
    return user.tenantId;
  }

  throw new ForbiddenException('Unknown role');
}

export function isRoot(user: AuthUser): boolean {
  return user.role === Role.root;
}
