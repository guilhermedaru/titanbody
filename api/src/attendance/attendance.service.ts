import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/auth.types';
import { requireTenantId } from '../auth/tenant.util';
import { WhatsAppStubService } from '../notifications/whatsapp-stub.service';
import { CreateCheckInDto } from './dto/create-check-in.dto';
import { CreateMissedDto } from './dto/create-missed.dto';
import { ScheduleRepositionDto } from './dto/schedule-reposition.dto';
import { allowsReposition } from './pricing.util';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsapp: WhatsAppStubService,
  ) {}

  async listCheckIns(
    user: AuthUser,
    opts: { studentId?: string; tenantId?: string },
  ) {
    const scope = await this.resolveStudentScope(user, opts);
    return this.prisma.checkIn.findMany({
      where: {
        tenantId: scope.tenantId,
        ...(scope.studentId ? { studentId: scope.studentId } : {}),
      },
      include: {
        student: { select: { id: true, name: true } },
        missedClass: true,
      },
      orderBy: { checkedInAt: 'desc' },
    });
  }

  async listMissed(
    user: AuthUser,
    opts: { studentId?: string; tenantId?: string; openOnly?: boolean },
  ) {
    const scope = await this.resolveStudentScope(user, opts);
    return this.prisma.missedClass.findMany({
      where: {
        tenantId: scope.tenantId,
        ...(scope.studentId ? { studentId: scope.studentId } : {}),
        ...(opts.openOnly ? { repositioned: false } : {}),
      },
      include: {
        student: { select: { id: true, name: true, pricingType: true } },
        checkIn: true,
      },
      orderBy: { missedAt: 'desc' },
    });
  }

  async pendingRepositions(
    user: AuthUser,
    studentId: string,
    tenantIdQuery?: string,
  ) {
    const student = await this.requireStudent(user, studentId, tenantIdQuery);
    if (!allowsReposition(student.pricingType)) {
      return { allowsReposition: false, pending: [] };
    }
    const pending = await this.prisma.missedClass.findMany({
      where: {
        studentId: student.id,
        tenantId: student.tenantId,
        repositioned: false,
      },
      orderBy: { missedAt: 'asc' },
    });
    return { allowsReposition: true, pending };
  }

  async checkIn(user: AuthUser, dto: CreateCheckInDto) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const student = await this.requireStudent(
      user,
      dto.studentId,
      dto.tenantId,
    );
    const instructorId = student.tenantId;

    let missedClassId: string | undefined;
    let isReposition = false;

    if (dto.isReposition) {
      if (!allowsReposition(student.pricingType)) {
        throw new BadRequestException(
          'Student pricing type does not allow reposition',
        );
      }
      if (!dto.missedClassId) {
        throw new BadRequestException(
          'missedClassId is required when isReposition is true',
        );
      }
      const missed = await this.prisma.missedClass.findUnique({
        where: { id: dto.missedClassId },
      });
      if (
        !missed ||
        missed.studentId !== student.id ||
        missed.tenantId !== student.tenantId
      ) {
        throw new NotFoundException('Missed class not found');
      }
      if (missed.repositioned) {
        throw new BadRequestException('Missed class already repositioned');
      }
      missedClassId = missed.id;
      isReposition = true;
    }

    const checkedInAt = dto.checkedInAt
      ? new Date(dto.checkedInAt)
      : new Date();

    const checkIn = await this.prisma.$transaction(async (tx) => {
      const created = await tx.checkIn.create({
        data: {
          tenantId: student.tenantId,
          studentId: student.id,
          instructorId,
          checkedInAt,
          latitude: dto.latitude,
          longitude: dto.longitude,
          isReposition,
          missedClassId,
        },
        include: {
          student: { select: { id: true, name: true, whatsapp: true } },
          missedClass: true,
        },
      });

      if (isReposition && missedClassId) {
        await tx.missedClass.update({
          where: { id: missedClassId },
          data: {
            repositioned: true,
            repositionAt: checkedInAt,
          },
        });
      }

      return created;
    });

    await this.whatsapp.send(checkIn.student.whatsapp, {
      type: isReposition ? 'reposition_check_in' : 'class_check_in',
      studentId: student.id,
      checkInId: checkIn.id,
      checkedInAt: checkIn.checkedInAt,
      isReposition,
      missedClassId: missedClassId ?? null,
      latitude: checkIn.latitude,
      longitude: checkIn.longitude,
    });

    return checkIn;
  }

  async flagMissed(user: AuthUser, dto: CreateMissedDto) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const student = await this.requireStudent(
      user,
      dto.studentId,
      dto.tenantId,
    );
    if (!allowsReposition(student.pricingType)) {
      throw new BadRequestException(
        'Student pricing type does not allow miss/reposition (use hourly_with_reposition)',
      );
    }

    const missed = await this.prisma.missedClass.create({
      data: {
        tenantId: student.tenantId,
        studentId: student.id,
        missedAt: new Date(dto.missedAt),
        repositionAt: dto.repositionAt ? new Date(dto.repositionAt) : null,
        repositioned: false,
      },
      include: {
        student: { select: { id: true, name: true, whatsapp: true } },
      },
    });

    await this.whatsapp.send(missed.student.whatsapp, {
      type: 'class_missed',
      studentId: student.id,
      missedClassId: missed.id,
      missedAt: missed.missedAt,
      scheduledRepositionAt: missed.repositionAt,
    });

    return missed;
  }

  async scheduleReposition(
    user: AuthUser,
    missedId: string,
    dto: ScheduleRepositionDto,
  ) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const missed = await this.prisma.missedClass.findUnique({
      where: { id: missedId },
      include: { student: true },
    });
    if (!missed) {
      throw new NotFoundException('Missed class not found');
    }
    await this.requireStudent(user, missed.studentId, dto.tenantId);
    if (missed.repositioned) {
      throw new BadRequestException('Already repositioned');
    }
    if (!allowsReposition(missed.student.pricingType)) {
      throw new BadRequestException(
        'Student pricing type does not allow reposition',
      );
    }

    const updated = await this.prisma.missedClass.update({
      where: { id: missedId },
      data: { repositionAt: new Date(dto.repositionAt) },
      include: {
        student: { select: { id: true, name: true, whatsapp: true } },
      },
    });

    await this.whatsapp.send(updated.student.whatsapp, {
      type: 'reposition_scheduled',
      studentId: updated.studentId,
      missedClassId: updated.id,
      repositionAt: updated.repositionAt,
    });

    return updated;
  }

  private async requireStudent(
    user: AuthUser,
    studentId: string,
    tenantIdQuery?: string,
  ) {
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
    });
    if (!student) {
      throw new NotFoundException('Student not found');
    }
    if (user.role === Role.root) {
      return student;
    }
    if (user.role === Role.student) {
      if (student.userId !== user.id) {
        throw new NotFoundException('Student not found');
      }
      return student;
    }
    const tenantId = requireTenantId(user, tenantIdQuery);
    if (student.tenantId !== tenantId) {
      throw new NotFoundException('Student not found');
    }
    return student;
  }

  private async resolveStudentScope(
    user: AuthUser,
    opts: { studentId?: string; tenantId?: string },
  ): Promise<{ tenantId: string; studentId?: string }> {
    if (user.role === Role.student) {
      const mine = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      if (!mine) {
        throw new NotFoundException('Student profile not found');
      }
      return { tenantId: mine.tenantId, studentId: mine.id };
    }
    const tenantId = requireTenantId(user, opts.tenantId);
    return { tenantId, studentId: opts.studentId };
  }
}
