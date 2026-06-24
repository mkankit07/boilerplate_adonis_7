import type { HttpContext } from '@adonisjs/core/http';
import type { NextFn } from '@adonisjs/core/types/http';

export default class RequestLoggerMiddleware {
  async handle(ctx: HttpContext, next: NextFn): Promise<void> {
    return next();
  }
}
