import { Kafka, type LogEntry, type Producer, type ProducerRecord } from 'kafkajs';
import kafkaConfig from '#config/kafka';
import { KafkaErrorCodeEnum } from '#contracts/enums/error_codes';
import emitter from '@adonisjs/core/services/emitter';
import CommonHelper from '#helpers/common';

export abstract class BaseKafkaProducer<T extends Record<string, unknown>> {
  private isProducerInitialized = false;

  private readonly kafka: Kafka;

  private readonly producer: Producer;

  protected constructor() {
    this.kafka = new Kafka({
      clientId: kafkaConfig.clientId,
      brokers: kafkaConfig.brokers,
      ssl: CommonHelper.isProduction(),
      connectionTimeout: kafkaConfig.connectionTimeout,
      requestTimeout: kafkaConfig.requestTimeout,
      retry: kafkaConfig.retry,
      logCreator:
        () =>
        (entry: LogEntry): void => {
          try {
            entry.log.code = this.getErrorCode(entry);
            emitter.emit('log-object', {
              error: entry.log,
              context: 'kafka',
              message: 'kafka-log',
            });
          } catch (_error) {
            console.error('Kafka log error:', entry.log);
          }
        },
    });

    this.producer = this.kafka.producer();
  }

  protected abstract get topic(): string;

  protected serialize(message: T): string {
    return JSON.stringify(message);
  }

  public async connectProducer(): Promise<void> {
    if (this.isProducerInitialized) {
      return;
    }

    try {
      await this.producer.connect();
      this.isProducerInitialized = true;
    } catch (error) {
      throw new Error(`Failed to connect Kafka producer for ${this.topic}`, { cause: error });
    }
  }

  public async disconnectProducer(): Promise<void> {
    if (!this.isProducerInitialized) {
      return;
    }

    try {
      await this.producer.disconnect();
      this.isProducerInitialized = false;
    } catch (error) {
      throw new Error(`Failed to disconnect Kafka producer for ${this.topic}`, { cause: error });
    }
  }

  protected async publish(message: T): Promise<void> {
    await this.connectProducer();

    const record: ProducerRecord = {
      topic: this.topic,
      messages: [{ value: this.serialize(message) }],
    };

    await this.producer.send(record);
  }

  protected async publishBatch(messages: T[]): Promise<void> {
    if (messages.length === 0) {
      return;
    }

    await this.connectProducer();

    const record: ProducerRecord = {
      topic: this.topic,
      messages: messages.map((message) => ({ value: this.serialize(message) })),
    };

    await this.producer.send(record);
  }

  private getErrorCode(error: LogEntry): string | undefined {
    for (const [key, errorMessage] of Object.entries(KafkaErrorCodeEnum)) {
      if (error.log?.error === errorMessage) {
        return key;
      }
    }
    return;
  }
}
