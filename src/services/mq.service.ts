import amqplib from 'amqplib'

import { logger } from '../core/logger'
import AppError from '../errors/AppError'
import { ensureEnv } from '../utils/ensureEnv'

import type { Channel, ChannelModel } from 'amqplib'

export interface ProviderQueue {
  send(message: object): Promise<void>
}

export interface ConsumerQueue {
  consume(handler: (message: object) => Promise<void>): Promise<void>
}

abstract class BaseQueue {
  private static connection?: ChannelModel | null
  private static channel?: Channel

  protected async getChannel(): Promise<Channel | null> {
    if (!BaseQueue.channel) {
      BaseQueue.connection = await BaseQueue.createConnection()
      BaseQueue.channel = await BaseQueue.connection?.createChannel()
    }
    return BaseQueue.channel || null
  }

  static async createConnection(): Promise<ChannelModel | null> {
    try {
      if (!this.connection) {
        logger.info('Connecting to Rabbtmq...')
        this.connection = await amqplib.connect(ensureEnv('RABBITMQ_URI'))
        logger.info('Connected to Rabbitmq')
      }
      return this.connection
    } catch (error) {
      if (error instanceof AppError) {
        logger.warn(`${error.message}. Some features may not work`)
        return null
      }
      const message = error instanceof Error ? (error.stack ?? error.message) : String(error)
      logger.error(message)
      logger.warn('RabbitMQ failed to report ready. Some features may not work')
    }
    return null
  }
}

export default BaseQueue
