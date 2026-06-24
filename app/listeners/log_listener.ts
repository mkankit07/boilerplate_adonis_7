import os from 'node:os';

import { type EventsList } from '@adonisjs/core/types';
import AppLogger from '../libraries/logger/logger.ts';

export default class LogListener {
  public async report(options: EventsList['log-object']): Promise<void> {
    const error = options?.error || null;
    const message = options?.message || 'error';
    const context = options?.context;
    const serverIp = os.hostname();
    await AppLogger.logObject({ ...error, serverIp, context }, message, 'error');
  }
}
