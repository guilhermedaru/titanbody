import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ModuleKey, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/auth.types';
import { InstructorSignupDto } from './dto/signup.dto';

const CATALOG: { key: ModuleKey; name: string; description: string }[] = [
  {
    key: ModuleKey.basic,
    name: 'Basic',
    description:
      'Students, exercises, training programs, medical history, check-in, pricing',
  },
  {
    key: ModuleKey.gain_control,
    name: 'Gain Control',
    description: 'Body measurements over time with period comparison deltas',
  },
];

@Injectable()
export class CommercialService {
  constructor(private readonly prisma: PrismaService) {}

  catalog() {
    return { modules: CATALOG };
  }

  async signup(dto: InstructorSignupDto) {
    const email = dto.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const selected = new Set<ModuleKey>(dto.modules);
    selected.add(ModuleKey.basic);

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: Role.instructor,
          name: dto.name,
          active: true,
        },
      });
      const instructor = await tx.instructor.create({
        data: { userId: user.id, active: true },
      });
      await tx.user.update({
        where: { id: user.id },
        data: { tenantId: instructor.id },
      });

      for (const key of Object.values(ModuleKey)) {
        await tx.entitlement.create({
          data: {
            tenantId: instructor.id,
            module: key,
            active: selected.has(key),
          },
        });
      }

      return { user, instructor, modules: [...selected] };
    });

    return {
      ok: true,
      instructorId: result.instructor.id,
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
        role: result.user.role,
      },
      modules: result.modules,
      message: 'Account created. Sign in to open the instructor portal.',
    };
  }

  async listInstructors(_user: AuthUser) {
    return this.prisma.instructor.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            active: true,
            createdAt: true,
          },
        },
        entitlements: true,
        _count: { select: { students: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async setInstructorActive(
    _user: AuthUser,
    instructorId: string,
    active: boolean,
  ) {
    const instructor = await this.prisma.instructor.findUnique({
      where: { id: instructorId },
    });
    if (!instructor) {
      throw new NotFoundException('Instructor not found');
    }
    const [updated] = await this.prisma.$transaction([
      this.prisma.instructor.update({
        where: { id: instructorId },
        data: { active },
      }),
      this.prisma.user.update({
        where: { id: instructor.userId },
        data: { active },
      }),
    ]);
    return updated;
  }
}
