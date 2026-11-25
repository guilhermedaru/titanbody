import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** MVP WhatsApp adapter — logs payloads, does not send. */
@Injectable()
export class WhatsAppStubService {
  private readonly logger = new Logger(WhatsAppStubService.name);

  constructor(private readonly prisma: PrismaService) {}

  async send(to: string, payload: Record<string, unknown>) {
    this.logger.log(
      `[WhatsAppStub] to=${to} payload=${JSON.stringify(payload)}`,
    );
    await this.prisma.notificationLog.create({
      data: {
        channel: 'whatsapp_stub',
        to,
        payload: payload as Prisma.InputJsonValue,
      },
    });
    return { ok: true, simulated: true };
  }
}
