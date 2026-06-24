import app from '@adonisjs/core/services/app';
import { Kafka, type Admin, type Consumer, type EachMessagePayload, type LogEntry } from 'kafkajs';
import kafkaConfig from '#config/kafka';
import { KafkaErrorCodeEnum } from '#contracts/enums/error_codes';
import emitter from '@adonisjs/core/services/emitter';
import CommonHelper from '#helpers/common';

export abstract class BaseKafkaConsumer<T extends Record<string, unknown>> {
  private isConsumerInitialized = false;

  private readonly consumerGroupId: string;

  private readonly kafka: Kafka;

  private readonly consumer: Consumer;

  private readonly admin: Admin;

  protected constructor(groupId: string) {
    this.consumerGroupId = groupId;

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

    this.consumer = this.kafka.consumer({
      groupId: this.consumerGroupId,
      sessionTimeout: kafkaConfig.consumer.sessionTimeout,
      rebalanceTimeout: kafkaConfig.consumer.rebalanceTimeout,
    });
    this.admin = this.kafka.admin();
  }

  protected abstract get topic(): string;

  protected abstract process(payload: T): Promise<boolean>;

  protected get fromBeginning(): boolean {
    return kafkaConfig.consumer.fromBeginning;
  }

  public async connectConsumer(): Promise<void> {
    if (this.isConsumerInitialized || app.getEnvironment() !== 'web') {
      return;
    }

    try {
      await this.consumer.connect();
      await this.admin.connect();
      await this.consumer.subscribe({ topics: [this.topic], fromBeginning: this.fromBeginning });

      const topicMetaData = await this.admin.fetchTopicMetadata({ topics: [this.topic] });
      const numberOfPartitions = topicMetaData.topics?.[0].partitions?.length ?? 1;

      await this.consumer.run({
        autoCommit: false,
        partitionsConsumedConcurrently: numberOfPartitions,
        eachMessage: (payload) => this.consumerMessageHandler(payload),
      });

      this.isConsumerInitialized = true;
    } catch (error) {
      throw new Error(`Failed to connect Kafka consumer for ${this.topic}`, { cause: error });
    } finally {
      try {
        await this.admin.disconnect();
      } catch (_error) {
        // no-op
      }
    }
  }

  public async disconnectConsumer(): Promise<void> {
    if (!this.isConsumerInitialized || app.getEnvironment() !== 'web') {
      return;
    }

    try {
      await this.consumer.disconnect();
      this.isConsumerInitialized = false;
    } catch (error) {
      throw new Error(`Failed to disconnect Kafka consumer for ${this.topic}`, { cause: error });
    }
  }

  private async consumerMessageHandler({ topic, partition, message }: EachMessagePayload): Promise<void> {
    const payload = message.value?.toString();
    const currentOffset = Number(message.offset);
    const nextOffset = currentOffset + 1;

    if (!payload) {
      await this.consumer.commitOffsets([{ topic, partition, offset: nextOffset.toString() }]);
      return;
    }

    try {
      const parsed = JSON.parse(payload) as T;
      const processed = await this.process(parsed);

      if (!processed) {
        return;
      }

      await this.consumer.commitOffsets([{ topic, partition, offset: nextOffset.toString() }]);
    } catch (error) {
      console.error(`Kafka message processing failed for ${this.topic}`, error);
    }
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
