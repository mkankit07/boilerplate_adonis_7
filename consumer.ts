import 'newrelic';
import 'reflect-metadata';
import { Ignitor, prettyPrintError } from '@adonisjs/core';
import { Settings } from 'luxon';
import pg from 'pg';

pg.types.setTypeParser(20, Number.parseInt);
Settings.defaultZone = 'Asia/Kolkata';

/**
 * URL to the application root
 */
const APP_ROOT = new URL('./', import.meta.url);

/**
 * The importer is used to import files in context of the application
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const IMPORTER = (filePath: string): Promise<any> => {
  if (filePath.startsWith('./') || filePath.startsWith('../')) {
    return import(new URL(filePath, APP_ROOT).href);
  }
  return import(filePath);
};

/**
 * Bootstrap the AdonisJS application and start queue consumers
 */
new Ignitor(APP_ROOT, { importer: IMPORTER })
  .tap((app) => {
    app.ready(async () => {
      await import('#start/vine');
      await import('#start/initiate_queue');
      const { default: QueueService } = await import('#services/queue_service');
      await QueueService.startQueue();
    });
    app.listen('SIGTERM', () => app.terminate());
    app.listenIf(app.managedByPm2, 'SIGINT', () => app.terminate());
  })
  .httpServer()
  .start()
  .catch((error) => {
    process.exitCode = 1;
    prettyPrintError(error);
  });
