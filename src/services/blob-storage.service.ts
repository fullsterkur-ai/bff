import {
  BlobSASPermissions,
  BlobServiceClient,
  generateBlobSASQueryParameters,
  StorageSharedKeyCredential,
} from '@azure/storage-blob'

import { logger } from '../core/logger'
import AppError from '../errors/AppError'
import { ensureEnv } from '../utils/ensureEnv'

import type { BlobClient } from '@azure/storage-blob'

type ContainerKey = 'AZURE_CLOUD_MEDIA_CONTAINER_NAME' & string

const ensureContainers = async (): Promise<void> => {
  try {
    logger.info('Ensuring azure blob containers are up...')
    const serviceClient = getServiceClient()
    const containers: ContainerKey[] = ['AZURE_CLOUD_MEDIA_CONTAINER_NAME']

    for (const key of containers) {
      const containerName = ensureEnv(key)
      await serviceClient.getContainerClient(containerName).createIfNotExists()
      logger.info(`Container ready: ${containerName}`)
    }
  } catch (error) {
    if (error instanceof AppError) {
      logger.warn(`${error.message}. Some features may not work`)
      return
    }
    const message = error instanceof Error ? (error.stack ?? error.message) : String(error)
    logger.error(`Failed to ensure Azure containers: ${message}`)
    logger.warn('Azure containers failed to report ready. Some features may not work')
  }
}

const getServiceClient = (): BlobServiceClient =>
  BlobServiceClient.fromConnectionString(ensureEnv('AZURE_STORAGE_CONNECTION_STRING'))

const getSasUrl = (containerKey: ContainerKey, blobName: string): string => {
  const containerName = ensureEnv(containerKey)
  const storageUri = ensureEnv('AZURE_STORAGE_URI')
  const sasQueryParams = generateBlobSASQueryParameters(
    {
      containerName,
      blobName,
      permissions: BlobSASPermissions.parse('w'),
      expiresOn: new Date(Date.now() + 10 * 60 * 1000),
    },
    new StorageSharedKeyCredential(ensureEnv('AZURE_ACCOUNT_NAME'), ensureEnv('AZURE_ACCOUNT_KEY')),
  )
  return `${storageUri}/${containerName}/${blobName}?${sasQueryParams.toString()}`
}

const getReadUrl = async (containerKey: ContainerKey, blobName: string): Promise<string> => {
  const blobClient = getBlobClientFor(containerKey, blobName)
  const readUrl = await blobClient.generateSasUrl({
    permissions: BlobSASPermissions.parse('r'),
    expiresOn: new Date(Date.now() + 10 * 60 * 1000),
  })
  return readUrl
}

const getBlobClientFor = (containerName: ContainerKey, blobName: string): BlobClient => {
  return getServiceClient().getContainerClient(ensureEnv(containerName)).getBlobClient(blobName)
}

export type { ContainerKey }

export default {
  getSasUrl,
  getReadUrl,
  getServiceClient,
  getBlobClientFor,
  ensureContainers,
}
