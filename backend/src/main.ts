import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { json, urlencoded, type Request } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(json({ limit: '2mb' }));
  app.use(urlencoded({ extended: true, limit: '2mb' }));

  const configuredOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowedOrigins = new Set<string>([
    'http://localhost:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
    ...configuredOrigins,
  ]);

  app.enableCors((req: Request, callback) => {
    const origin = req.headers.origin;
    if (!origin) {
      callback(null, {
        origin: false,
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
        allowedHeaders: 'Content-Type,Authorization',
      });
      return;
    }

    let allow = allowedOrigins.has(origin);
    if (!allow) {
      try {
        const parsed = new URL(origin);
        const hostHeader = String(
          req.headers['x-forwarded-host'] || req.headers.host || '',
        )
          .split(',')[0]
          .trim();
        if (
          (hostHeader && parsed.host === hostHeader) ||
          (parsed.protocol === 'https:' && parsed.hostname.endsWith('.run.app'))
        ) {
          allow = true;
        }
      } catch {
        allow = false;
      }
    }

    callback(null, {
      origin: allow ? origin : false,
      credentials: true,
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
      allowedHeaders: 'Content-Type,Authorization',
    });
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Cobra MikroTik Manager API')
    .setDescription(
      'REST API لإدارة راوترات MikroTik Hotspot في الكافيهات والنوادي بقاعدة بيانات SQLite محلية (Control Plane Only)',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = Number(process.env.PORT) || 4000;
  await app.listen(port, '0.0.0.0');

  console.log(`🚀 Cobra NestJS API running on http://localhost:${port}/api`);
  console.log(`📚 Swagger Docs ready at http://localhost:${port}/docs`);
}

bootstrap();
