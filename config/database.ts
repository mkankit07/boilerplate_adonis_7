import env from '#start/env';
import { defineConfig } from '@adonisjs/lucid';
import CommonHelper from '#helpers/common';

const dbConfig = defineConfig({
  connection: 'postgres',
  connections: {
    postgres: {
      client: 'pg',
      connection: {
        host: env.get('DB_HOST'),
        port: env.get('DB_PORT'),
        user: env.get('DB_USER'),
        password: env.get('DB_PASSWORD').release(),
        database: env.get('DB_DATABASE'),
      },
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
        tableName: 'tbl_adonis_schema',
        disableRollbacksInProduction: true,
      },
      schemaGeneration: {
        enabled: true,
        outputPath: 'database/schema.ts',
        rulesPaths: ['database/schema_rules.ts'],
      },
      debug: !CommonHelper.isProduction(),
    },
    postgres_read: {
      client: 'pg',
      connection: {
        host: env.get('READ_DB_HOST'),
        port: env.get('READ_DB_PORT'),
        user: env.get('READ_DB_USER'),
        password: env.get('READ_DB_PASSWORD').release(),
        database: env.get('READ_DB_DATABASE'),
      },
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
        tableName: 'tbl_adonis_schema',
        disableRollbacksInProduction: true,
      },
      schemaGeneration: {
        enabled: true,
        outputPath: 'database/schema.ts',
        rulesPaths: ['database/schema_rules.ts'],
      },
      debug: !CommonHelper.isProduction(),
    },
  },
});

export default dbConfig;
