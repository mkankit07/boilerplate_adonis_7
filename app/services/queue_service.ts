import path from 'node:path';
import app from '@adonisjs/core/services/app';
import fs from 'node:fs';

class QueueService {
  private queueListCache: string[] | null = null;

  private get queueFolderPath(): string {
    return path.join(app.appRoot.pathname, 'app/queues');
  }

  private async getQueueList(): Promise<string[]> {
    if (this.queueListCache) {
      return this.queueListCache;
    }

    const files = await fs.promises.readdir(this.queueFolderPath);
    this.queueListCache = files
      .filter((file) => file.endsWith('_queue.ts') && file !== 'base_kafka_queue.ts')
      .map((file) => path.join(this.queueFolderPath, file));

    return this.queueListCache;
  }

  public async startQueue(): Promise<void> {
    const queueList = await this.getQueueList();
    const startQueuePromises = queueList.map(async (queue) => {
      try {
        const { default: queueInstance } = await import(queue);
        await queueInstance.connectConsumer();
      } catch (error) {
        console.error(`Failed to start queue consumer from ${queue}`, error);
      }
    });

    await Promise.allSettled(startQueuePromises);
  }

  public async stopQueue(): Promise<void> {
    const queueList = await this.getQueueList();
    const stopQueuePromises = queueList.map(async (queue) => {
      try {
        const { default: queueInstance } = await import(queue);
        await queueInstance.disconnectProducer();
        await queueInstance.disconnectConsumer();
      } catch (error) {
        console.error(`Failed to stop queue consumer from ${queue}`, error);
      }
    });

    await Promise.allSettled(stopQueuePromises);
  }
}

export default new QueueService();
