import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ensureUploadDirs, uploadsRoot } from './exercises/exercise-media';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors({
    origin: true,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  ensureUploadDirs();
  app.useStaticAssets(uploadsRoot(), { prefix: '/uploads/' });
  const port = Number(process.env.API_PORT ?? 3001);
  await app.listen(port);
  console.log(`Titanbody API listening on http://localhost:${port}`);
}

bootstrap();
