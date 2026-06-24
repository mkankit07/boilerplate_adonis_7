import env from '#start/env';

const kafkaConfig = {
  clientId: env.get('KAFKA_CLIENT_ID'),
  brokers: env
    .get('KAFKA_BROKER_LIST')
    .split(',')
    .map((broker) => broker.trim())
    .filter(Boolean),
  connectionTimeout: 10_000,
  requestTimeout: 30_000,
  retry: {
    initialRetryTime: 300,
    retries: 8,
    factor: 0.2,
    multiplier: 2,
    maxRetryTime: 30_000,
  },
  consumer: {
    fromBeginning: false,
    sessionTimeout: 1000 * 60 * 5,
    rebalanceTimeout: 1000 * 60,
  },
};

export default kafkaConfig;
