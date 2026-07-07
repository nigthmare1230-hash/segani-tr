import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // ── Helmet: headers HTTP de seguridad ───────────────────────
  // Protege contra XSS, clickjacking, sniffing de contenido, etc.
  // Se desactiva CSP en desarrollo para que el Vite HMR funcione.
  app.use(
    helmet({
      contentSecurityPolicy: process.env.NODE_ENV === 'production',
      crossOriginEmbedderPolicy: false, // necesario para Socket.IO
    }),
  );

  app.setGlobalPrefix('api');

  app.enableCors({
    origin: process.env.NODE_ENV === 'production'
      ? (process.env.FRONTEND_URL ?? 'http://localhost:5173')
      : true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
      skipMissingProperties: false,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads',
  });

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`🚀 SEGANI-TR Backend en: http://localhost:${port}/api`);
  console.log(`🔌 WebSocket Gateway escuchando en namespace /avisos`);
  console.log(`🛡️  Helmet activado | Rate limiting: 10 intentos/min en auth`);
}

bootstrap();
