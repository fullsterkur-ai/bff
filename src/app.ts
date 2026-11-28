import connectDB from './config/db'
import authService from './services/auth.service'
import blobStorageService from './services/blob-storage.service'
import BaseQueue from './services/mq.service'
import userService from './services/user.service'
import startServer from './server'

const start = async (): Promise<void> => {
  authService.ensureJwtSecret()
  await connectDB()
  await userService.initializePopulation()
  await BaseQueue.createConnection()
  await blobStorageService.ensureContainers()
  await startServer()
}

void start()
