import {
  HttpStatus,
  StandardSchemaValidationPipe,
  VersioningType,
  type INestApplication,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { httpLogger } from './common/http-logger.js';
import { ProblemDetailsFilter } from './common/problem-details.js';

/** App-wide setup shared by `main.ts` and the e2e tests. */
export function configureApp(app: INestApplication): INestApplication {
  app.use(httpLogger);
  // Browsers send an OPTIONS preflight for cross-origin JSON/Authorization
  // requests; without CORS it matches no route and fails with a 404.
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim()),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    maxAge: 600,
  });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    }),
  );
  app.useGlobalFilters(new ProblemDetailsFilter(app.get(HttpAdapterHost)));
  return app;
}
