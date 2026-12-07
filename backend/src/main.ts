import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger, ValidationPipe } from '@nestjs/common';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load .env from root or backend
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function bootstrap() {
  const logger = new Logger('HospitalOSBootstrap');
  const app = await NestFactory.create(AppModule);

  // Enable CORS
  app.enableCors({
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Swagger OpenAPI Documentation
  const config = new DocumentBuilder()
    .setTitle('HospitalOS REST API')
    .setDescription(
      'Real-Time Hospital Operations & Patient Journey Management Platform API Documentation with complete schema endpoints and role-based access.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port);

  logger.log(`=======================================================`);
  logger.log(` HospitalOS Backend is running on: http://localhost:${port}`);
  logger.log(` Swagger Documentation:           http://localhost:${port}/api/docs`);
  logger.log(` WebSocket Real-time Gateway:     ws://localhost:${port}`);
  logger.log(`=======================================================`);
}

bootstrap();
