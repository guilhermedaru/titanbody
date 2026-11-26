import { Role } from '@prisma/client';

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
  tenantId: string | null;
  name: string;
};

export type JwtPayload = {
  sub: string;
  email: string;
  role: Role;
  tenantId: string | null;
};
