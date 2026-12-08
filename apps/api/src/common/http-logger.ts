import { Logger } from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';

const logger = new Logger('HTTP');

/**
 * Access log: one line per request (method, URL, status, duration, origin).
 * Registered with `app.use()` so it also covers requests that never reach a
 * route, such as unmatched paths and CORS preflights.
 */
export function httpLogger(
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
): void {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const origin = req.headers.origin ? ` origin=${req.headers.origin}` : '';
    const message = `${req.method} ${req.url} ${res.statusCode} ${ms.toFixed(0)}ms${origin}`;
    if (res.statusCode >= 500) logger.error(message);
    else if (res.statusCode >= 400) logger.warn(message);
    else logger.log(message);
  });
  next();
}
