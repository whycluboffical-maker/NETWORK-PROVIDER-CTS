import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

// Comma-separated list of allowed frontend origins, e.g.
// CORS_ORIGINS="https://app.example.com,https://www.example.com"
// Falls back to the local Vite dev server when unset.
function corsOrigins(): string[] {
  const configured = process.env.CORS_ORIGINS?.trim();
  if (!configured) {
    return ['http://localhost:5173', 'http://localhost:3000'];
  }
  return configured
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: corsOrigins(),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Drain in-flight requests and close the database pool on SIGTERM instead of
  // dropping connections mid-request when the orchestrator recycles the task.
  app.enableShutdownHooks();

  // Bind to 0.0.0.0 so the app is reachable inside a container / behind a
  // load balancer. Defaulting to localhost would make it unreachable on ECS.
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
bootstrap();