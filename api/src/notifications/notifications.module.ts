import { Global, Module } from '@nestjs/common';
import { WhatsAppStubService } from './whatsapp-stub.service';

@Global()
@Module({
  providers: [WhatsAppStubService],
  exports: [WhatsAppStubService],
})
export class NotificationsModule {}
