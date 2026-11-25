import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/auth.types';
import { requireTenantId } from '../auth/tenant.util';
import { CreateExerciseDto } from './dto/create-exercise.dto';
import { UpdateExerciseDto } from './dto/update-exercise.dto';

@Injectable()
export class ExercisesService {
  constructor(private readonly prisma: PrismaService) {}

  listMuscleGroups() {
    return this.prisma.muscleGroup.findMany({
      orderBy: [{ level: 'asc' }, { name: 'asc' }],
      include: { children: true },
      where: { level: 1 },
    });
  }

  async list(
    user: AuthUser,
    opts: {
      scope?: 'global' | 'custom' | 'all';
      muscleGroupL1?: string;
      muscleGroupL2?: string;
      tenantId?: string;
    },
  ) {
    const scope = opts.scope ?? 'all';
    let tenantFilter: string | null | undefined;

    if (scope === 'global') {
      tenantFilter = null;
    } else if (scope === 'custom') {
      tenantFilter = requireTenantId(user, opts.tenantId);
    }

    const muscleIds: string[] = [];
    if (opts.muscleGroupL2) {
      muscleIds.push(opts.muscleGroupL2);
    } else if (opts.muscleGroupL1) {
      const children = await this.prisma.muscleGroup.findMany({
        where: { parentId: opts.muscleGroupL1 },
        select: { id: true },
      });
      muscleIds.push(opts.muscleGroupL1, ...children.map((c) => c.id));
    }

    const where =
      scope === 'all'
        ? {
            OR: [
              { tenantId: null },
              ...(user.role === Role.root && opts.tenantId
                ? [{ tenantId: opts.tenantId }]
                : user.tenantId
                  ? [{ tenantId: user.tenantId }]
                  : []),
            ],
            ...(muscleIds.length
              ? { muscleGroupId: { in: muscleIds } }
              : {}),
          }
        : {
            tenantId: tenantFilter,
            ...(muscleIds.length
              ? { muscleGroupId: { in: muscleIds } }
              : {}),
          };

    return this.prisma.exercise.findMany({
      where,
      include: {
        muscleGroup: { include: { parent: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createCustom(user: AuthUser, dto: CreateExerciseDto) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const tenantId = requireTenantId(user, dto.tenantId);
    await this.assertMuscleGroup(dto.muscleGroupId);
    return this.prisma.exercise.create({
      data: {
        name: dto.name,
        description: dto.description,
        gifUrl: dto.gifUrl,
        muscleGroupId: dto.muscleGroupId,
        tenantId,
      },
    });
  }

  async update(user: AuthUser, id: string, dto: UpdateExerciseDto) {
    const exercise = await this.prisma.exercise.findUnique({ where: { id } });
    if (!exercise) {
      throw new NotFoundException('Exercise not found');
    }
    if (exercise.tenantId === null && user.role !== Role.root) {
      throw new ForbiddenException('Only root can edit global exercises');
    }
    if (exercise.tenantId) {
      const tenantId = requireTenantId(user, dto.tenantId);
      if (exercise.tenantId !== tenantId && user.role !== Role.root) {
        throw new ForbiddenException();
      }
    }
    if (dto.muscleGroupId) {
      await this.assertMuscleGroup(dto.muscleGroupId);
    }
    return this.prisma.exercise.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        gifUrl: dto.gifUrl,
        muscleGroupId: dto.muscleGroupId,
      },
    });
  }

  async remove(user: AuthUser, id: string, tenantIdQuery?: string) {
    const exercise = await this.prisma.exercise.findUnique({ where: { id } });
    if (!exercise) {
      throw new NotFoundException('Exercise not found');
    }
    if (exercise.tenantId === null && user.role !== Role.root) {
      throw new ForbiddenException('Only root can delete global exercises');
    }
    if (exercise.tenantId) {
      const tenantId = requireTenantId(user, tenantIdQuery);
      if (exercise.tenantId !== tenantId && user.role !== Role.root) {
        throw new ForbiddenException();
      }
    }
    await this.prisma.exercise.delete({ where: { id } });
    return { ok: true };
  }

  private async assertMuscleGroup(id: string) {
    const mg = await this.prisma.muscleGroup.findUnique({ where: { id } });
    if (!mg) {
      throw new NotFoundException('Muscle group not found');
    }
  }
}
