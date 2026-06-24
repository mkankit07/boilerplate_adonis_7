import { BaseKafkaQueue } from '#queues/base_kafka_queue';
import _ from 'lodash';

type PayloadType = { id: string; retryCount?: number };

export type ParamsType = {
  id: string;
};

class ReportUpdateQueue extends BaseKafkaQueue<PayloadType> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public async storeError(error: any): Promise<void> {
    console.error('Error processing queue:', error);
  }

  public async send(options: Partial<ParamsType>): Promise<void> {
    try {
      console.log('Sending message to queue:', options);
      await this.add(options as PayloadType);
      console.log('Message sent to queue successfully:', options);
    } catch (error) {
      await this.storeError(error);
    }
  }

  public async retry({ id }: { id: string }): Promise<void> {
    try {
      await this.add({ id });
    } catch (error) {
      await this.storeError(error);
    }
  }

  public async process(payload: PayloadType): Promise<boolean> {
    console.log('Processing payload:', payload);
    return true;
  }
}

export default new ReportUpdateQueue();
