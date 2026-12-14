import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { UPLOAD_DIR } from './photos/upload-dir.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors({ origin: (process.env.WEB_ORIGIN || 'http://localhost:3000').split(',') });
  app.useStaticAssets(UPLOAD_DIR, { prefix: '/uploads/', maxAge: '7d' });
  app.enableShutdownHooks();

  const port = Number(process.env.PORT) || 4000;
  await app.listen(port);
  Logger.log(`룽지 서버가 http://localhost:${port} 에서 실행 중이에요`, 'Bootstrap');
}

void bootstrap();
