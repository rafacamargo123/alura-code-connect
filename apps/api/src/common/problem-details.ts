import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { STATUS_CODES } from 'node:http';
import { z } from 'zod';

/** RFC 9457 problem details, as sent with `Content-Type: application/problem+json`. */
export const problemDetailsSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.int(),
  detail: z.string().optional(),
  instance: z.string().optional(),
  code: z.string().optional(),
  errors: z.array(z.string()).optional(),
});

export type ProblemDetails = z.infer<typeof problemDetailsSchema>;

/** Answers every error with `application/problem+json` (RFC 9457). */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost;
    const ctx = host.switchToHttp();
    const request: unknown = ctx.getRequest();
    const response: unknown = ctx.getResponse();

    const problem =
      exception instanceof HttpException
        ? fromHttpException(exception)
        : this.internalError(exception);
    problem.instance = httpAdapter.getRequestUrl(request) as string;

    if (exception instanceof HttpException) {
      const method = httpAdapter.getRequestMethod(request) as string;
      this.logger.warn(
        `${method} ${problem.instance} -> ${problem.status}: ${problem.detail ?? problem.title}` +
          (problem.errors ? ` ${JSON.stringify(problem.errors)}` : ''),
      );
    }

    httpAdapter.setHeader(response, 'Content-Type', 'application/problem+json');
    httpAdapter.reply(response, problem, problem.status);
  }

  private internalError(exception: unknown): ProblemDetails {
    this.logger.error(
      'Unhandled exception',
      exception instanceof Error ? exception.stack : String(exception),
    );
    return base(HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

function base(status: number): ProblemDetails {
  return {
    type: 'about:blank',
    title: STATUS_CODES[status] ?? 'Error',
    status,
  };
}

function fromHttpException(exception: HttpException): ProblemDetails {
  const status = exception.getStatus();
  const problem = base(status);
  const body = exception.getResponse();

  if (typeof body === 'string') {
    problem.detail = body;
  } else if (body && typeof body === 'object' && 'message' in body) {
    const { message } = body;
    if (Array.isArray(message)) {
      problem.detail = 'Validation failed';
      problem.errors = message.map(String);
    } else if (typeof message === 'string' && message !== problem.title) {
      problem.detail = message;
    }
  }
  if (exception.errorCode) {
    problem.code = exception.errorCode;
  }
  return problem;
}
