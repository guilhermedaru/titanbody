import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/auth.types';
import { requireTenantId } from '../auth/tenant.util';
import { CreateProgramDto } from './dto/create-program.dto';
import { UpdateProgramDto } from './dto/update-program.dto';
const DUE_ALERT_DAYS = 7;

@Injectable()
export class ProgramsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: AuthUser, dto: CreateProgramDto) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const tenantId = requireTenantId(user, dto.tenantId);
    const student = await this.prisma.student.findUnique({
      where: { id: dto.studentId },
    });
    if (!student || student.tenantId !== tenantId) {
      throw new NotFoundException('Student not found in tenant');
    }

    const dueDate = dto.dueDate
      ? new Date(dto.dueDate)
      : this.computeDueDate(dto.durationUnit, dto.durationValue);

    return this.prisma.trainingProgram.create({
      data: {
        tenantId,
        studentId: dto.studentId,
        name: dto.name,
        durationUnit: dto.durationUnit,
        durationValue: dto.durationValue,
        dueDate,
        lists: {
          create: dto.lists.map((list, idx) => ({
            label: list.label,
            sortOrder: list.sortOrder ?? idx,
            items: {
              create: list.items.map((item, itemIdx) => ({
                exerciseId: item.exerciseId,
                series: item.series,
                reps: item.reps,
                comment: item.comment,
                sortOrder: item.sortOrder ?? itemIdx,
              })),
            },
          })),
        },
      },
      include: this.programInclude(),
    });
  }

  async findAll(user: AuthUser, opts: { studentId?: string; tenantId?: string }) {
    if (user.role === Role.student) {
      const student = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      if (!student) return [];
      return this.prisma.trainingProgram.findMany({
        where: { studentId: student.id },
        include: this.programInclude(),
        orderBy: { createdAt: 'desc' },
      });
    }

    const tenantId = requireTenantId(user, opts.tenantId);
    return this.prisma.trainingProgram.findMany({
      where: {
        tenantId,
        ...(opts.studentId ? { studentId: opts.studentId } : {}),
      },
      include: this.programInclude(),
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(user: AuthUser, id: string, tenantIdQuery?: string) {
    const program = await this.prisma.trainingProgram.findUnique({
      where: { id },
      include: this.programInclude(),
    });
    if (!program) {
      throw new NotFoundException('Program not found');
    }
    await this.assertProgramAccess(user, program, tenantIdQuery);
    return this.withProgress(program);
  }

  async update(user: AuthUser, id: string, dto: UpdateProgramDto) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const existing = await this.findOne(user, id, dto.tenantId);

    await this.prisma.$transaction(async (tx) => {
      await tx.trainingProgram.update({
        where: { id: existing.id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.durationUnit !== undefined
            ? { durationUnit: dto.durationUnit }
            : {}),
          ...(dto.durationValue !== undefined
            ? { durationValue: dto.durationValue }
            : {}),
          ...(dto.dueDate !== undefined
            ? { dueDate: new Date(dto.dueDate) }
            : {}),
          ...(dto.active !== undefined ? { active: dto.active } : {}),
        },
      });

      if (dto.lists) {
        await tx.trainingList.deleteMany({ where: { programId: existing.id } });
        for (const [idx, list] of dto.lists.entries()) {
          await tx.trainingList.create({
            data: {
              programId: existing.id,
              label: list.label,
              sortOrder: list.sortOrder ?? idx,
              items: {
                create: list.items.map((item, itemIdx) => ({
                  exerciseId: item.exerciseId,
                  series: item.series,
                  reps: item.reps,
                  comment: item.comment,
                  sortOrder: item.sortOrder ?? itemIdx,
                })),
              },
            },
          });
        }
      }
    });

    return this.findOne(user, id, dto.tenantId);
  }

  async remove(user: AuthUser, id: string, tenantIdQuery?: string) {
    const program = await this.findOne(user, id, tenantIdQuery);
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    await this.prisma.trainingProgram.delete({ where: { id: program.id } });
    return { ok: true };
  }

  async completeList(
    user: AuthUser,
    listId: string,
    note?: string,
  ) {
    const list = await this.prisma.trainingList.findUnique({
      where: { id: listId },
      include: { program: true },
    });
    if (!list) {
      throw new NotFoundException('List not found');
    }
    await this.assertProgramAccess(user, list.program);

    const completion = await this.prisma.listCompletion.create({
      data: {
        listId,
        confirmedBy: user.id,
        note,
      },
    });

    return completion;
  }

  /** Due-date alert hook — returns programs nearing due and optionally notifies via stub. */
  async dueAlerts(user: AuthUser, tenantIdQuery?: string, notify = false) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const tenantId = requireTenantId(user, tenantIdQuery);
    const horizon = new Date();
    horizon.setDate(horizon.getDate() + DUE_ALERT_DAYS);

    const programs = await this.prisma.trainingProgram.findMany({
      where: {
        tenantId,
        active: true,
        dueDate: { lte: horizon, gte: new Date() },
      },
      include: { student: true },
    });

    return {
      alertWindowDays: DUE_ALERT_DAYS,
      notified: false,
      notifyRequested: notify,
      programs: programs.map((p) => ({
        id: p.id,
        name: p.name,
        dueDate: p.dueDate,
        studentId: p.studentId,
        studentName: p.student.name,
      })),
    };
  }

  private programInclude() {
    return {
      lists: {
        orderBy: { sortOrder: 'asc' as const },
        include: {
          items: {
            orderBy: { sortOrder: 'asc' as const },
            include: {
              exercise: {
                include: { muscleGroup: { include: { parent: true } } },
              },
            },
          },
          completions: { orderBy: { confirmedAt: 'desc' as const } },
        },
      },
      student: true,
    };
  }

  private withProgress<
    T extends {
      lists: { id: string; label: string; completions: unknown[] }[];
      durationUnit: string;
      durationValue: number;
    },
  >(program: T) {
    const listStats = program.lists.map((list) => ({
      listId: list.id,
      label: list.label,
      completionCount: list.completions.length,
    }));
    const totalCompletions = listStats.reduce(
      (sum, l) => sum + l.completionCount,
      0,
    );
    return {
      ...program,
      progress: {
        listStats,
        totalListCompletions: totalCompletions,
        target:
          program.durationUnit === 'cycles'
            ? program.durationValue * program.lists.length
            : null,
      },
    };
  }

  private computeDueDate(
    unit: CreateProgramDto['durationUnit'],
    value: number,
  ): Date | null {
    if (unit !== 'weeks') {
      return null;
    }
    const due = new Date();
    due.setDate(due.getDate() + value * 7);
    return due;
  }

  private async assertProgramAccess(
    user: AuthUser,
    program: { tenantId: string; studentId: string },
    tenantIdQuery?: string,
  ) {
    if (user.role === Role.root) return;
    if (user.role === Role.student) {
      const student = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      if (!student || student.id !== program.studentId) {
        throw new NotFoundException('Program not found');
      }
      return;
    }
    const tenantId = requireTenantId(user, tenantIdQuery);
    if (program.tenantId !== tenantId) {
      throw new NotFoundException('Program not found');
    }
  }
}
