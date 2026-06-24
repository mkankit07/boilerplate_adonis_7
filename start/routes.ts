import ReportUpdateQueue from '../app/kafka/queues/test.ts';
/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router';

router.get('/', async () => {
  await ReportUpdateQueue.send({ id: '123' });
  return { hello: 'world' };
});
