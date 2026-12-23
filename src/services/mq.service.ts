import amqplib from 'amqplib'

import { logger } from '../core/logger'
import { ensureEnv } from '../utils/ensureEnv'

import type { Channel, ChannelModel } from 'amqplib'

export interface ProviderQueue {
  send(message: object): Promise<void>
}

export interface ConsumerQueue {
  consume(handler: (message: object) => Promise<void>): Promise<void>
}

abstract class BaseQueue {
  private static connection?: ChannelModel
  private static channel?: Channel

  protected async getChannel(): Promise<Channel> {
    if (!BaseQueue.channel) {
      BaseQueue.connection = await BaseQueue.createConnection()
      BaseQueue.channel = await BaseQueue.connection.createChannel()
    }
    return BaseQueue.channel
  }

  static async createConnection(): Promise<ChannelModel> {
    if (!this.connection) {
      logger.info('Connecting to Rabbitmq...')
      this.connection = await amqplib.connect(ensureEnv('RABBITMQ_URI'))
      logger.info('Connected to Rabbitmq')
    }
    return this.connection
  }
}

export default BaseQueue
