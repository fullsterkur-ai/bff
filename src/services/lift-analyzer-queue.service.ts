import { logger } from '../core/logger'
import AppError from '../errors/AppError'

import BaseQueue from './mq.service'

import type { ProviderQueue } from './mq.service'
import type { Channel } from 'amqplib'

class LiftAnalyzerQueue extends BaseQueue implements ProviderQueue {
  private readonly QUEUE_NAME = 'fullsterkur.ai:analyzer'

  async send(message: object): Promise<void> {
    const channel = await this.getChannel()
    if (!channel) throw new AppError('Failed to get a queue channel')
    await this.assertQueue(channel)
    channel.sendToQueue(this.QUEUE_NAME, Buffer.from(JSON.stringify(message)), { persistent: true })
  }

  async assertQueue(channel: Channel): Promise<void> {
    await channel.assertQueue(this.QUEUE_NAME, { durable: true })
    logger.debug(`Queue asserted ${this.QUEUE_NAME}...`)
  }
}

export default new LiftAnalyzerQueue()
