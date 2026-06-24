import _ from 'lodash';
import { BaseKafkaConsumer } from '../consumers/base_kafka_consumer.ts';
import { BaseKafkaProducer } from '../producers/base_kafka_producer.ts';

export abstract class BaseKafkaQueue<T extends Record<string, unknown>> extends BaseKafkaProducer<T> {
  private readonly consumer: QueueKafkaConsumer<T>;

  constructor() {
    super();
    this.consumer = new QueueKafkaConsumer(this);
  }

  protected get topic(): string {
    return `upi-${this.normalizedConstructorName()}-topic`;
  }

  protected get groupId(): string {
    return `upi-${this.normalizedConstructorName()}-consumer-group`;
  }

  public async connectConsumer(): Promise<void> {
    await this.consumer.connectConsumer();
  }

  public async disconnectConsumer(): Promise<void> {
    await this.consumer.disconnectConsumer();
  }

  public getTopic(): string {
    return this.topic;
  }

  public getGroupId(): string {
    return this.groupId;
  }

  protected async add(message: T): Promise<void> {
    await this.publish(message);
  }

  public async processMessage(payload: T): Promise<boolean> {
    return this.process(payload);
  }

  protected abstract process(payload: T): Promise<boolean>;

  private normalizedConstructorName(): string {
    return _.kebabCase(this.constructor.name.replace('Queue', ''));
  }
}

class QueueKafkaConsumer<T extends Record<string, unknown>> extends BaseKafkaConsumer<T> {
  constructor(private readonly queue: BaseKafkaQueue<T>) {
    super(queue.getGroupId());
  }

  protected get topic(): string {
    return this.queue.getTopic();
  }

  protected async process(payload: T): Promise<boolean> {
    return this.queue.processMessage(payload);
  }
}
