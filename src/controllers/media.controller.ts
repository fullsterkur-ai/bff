import { setTimeout } from 'node:timers/promises'

import { RestError } from '@azure/storage-blob'
import { randomUUID } from 'crypto'
import { ReasonPhrases, StatusCodes } from 'http-status-codes'
import mongoose from 'mongoose'

import { logger } from '../core/logger'
import blobStorageService from '../services/blob-storage.service'
import mediaService from '../services/media.service'
import createResponse from '../utils/createResponse'
import getApiUrl from '../utils/getApiUrl'

import type { MediaSchema } from '../models/media.model'
import type { TypedRequest } from '../types/express'
import type { BlobClient, BlobGetPropertiesResponse } from '@azure/storage-blob'
import type { NextFunction, Request, Response } from 'express'

export const createMediaUploadUrl = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const userId = req.user?.id
    if (!mongoose.isValidObjectId(userId))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const uuid = randomUUID()
    const url = blobStorageService.getSasUrl('AZURE_CLOUD_MEDIA_CONTAINER_NAME', uuid)
    await mediaService.createMediaForUser(new mongoose.Types.ObjectId(userId), uuid)
    return createResponse(res, StatusCodes.OK, { url, uuid })
  } catch (error) {
    next(error)
  }
}

async function _waitForUpload(
  blobClient: BlobClient,
  attempts = 5,
  delayMs = 2000,
): Promise<BlobGetPropertiesResponse | null> {
  for (let i = 0; i < attempts; i++) {
    logger.debug(`Waiting for media upload (attempt ${i + 1} of ${attempts})...`)
    try {
      const props = await blobClient.getProperties()
      if ((props.contentLength ?? 0) > 0) return props
    } catch (err) {
      if (!(err instanceof RestError && err.statusCode === 404)) throw err
    }
    if (i < attempts - 1) await setTimeout(delayMs)
  }
  return null
}

interface MediaUploadCompletionRequest {
  uuid?: string | undefined
  metadata?: Partial<MediaSchema> | undefined
}
export const completeMediaUpload = async (
  req: TypedRequest<MediaUploadCompletionRequest>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const userId = req.user?.id
    const uuid = req.body?.uuid
    const metadata = req.body?.metadata
    if (!mongoose.isValidObjectId(userId))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')
    if (!uuid || typeof uuid !== 'string')
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid body')

    const normalizedUuid = uuid.toString().trim()

    const media = await mediaService.getMediaForUserWithUUID(
      new mongoose.Types.ObjectId(userId),
      normalizedUuid,
    )
    if (!media) return createResponse(res, StatusCodes.FORBIDDEN, ReasonPhrases.FORBIDDEN)

    const blobClient = blobStorageService.getBlobClientFor('AZURE_CLOUD_MEDIA_CONTAINER_NAME', uuid)
    const blobProps = await _waitForUpload(blobClient)
    if (!blobProps) return createResponse(res, StatusCodes.CONFLICT, 'Upload could not be located')
    if (!blobProps.contentType)
      return createResponse(res, StatusCodes.FAILED_DEPENDENCY, 'Content type has not been set')

    await mediaService.updateMediaByUuid(normalizedUuid, {
      ...metadata,
      uuid: normalizedUuid,
      created: true,
      contentType: blobProps.contentType,
    })

    return createResponse(res, StatusCodes.OK, {
      url: `${getApiUrl()}/media/my/${uuid}.${blobProps.contentType.split('/')[1]}`,
    })
  } catch (error) {
    next(error)
  }
}

export const getMyMedia = async (
  req: Request<{ mediaId: string }>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const userId = req.user?.id
    const { mediaId } = req.params
    if (!mediaId) return createResponse(res, StatusCodes.BAD_REQUEST, ReasonPhrases.BAD_REQUEST)

    if (!mongoose.isValidObjectId(userId))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const [fileName, extension] = mediaId.split('.')
    if (!fileName || !extension)
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid filename or extension')
    const media = await mediaService.getMediaForUserWithUUID(
      new mongoose.Types.ObjectId(userId),
      fileName,
    )
    if (!media) return createResponse(res, StatusCodes.NOT_FOUND, ReasonPhrases.NOT_FOUND)

    const blobClient = blobStorageService.getBlobClientFor(
      'AZURE_CLOUD_MEDIA_CONTAINER_NAME',
      fileName,
    )

    const [buffer, properties] = await Promise.all([
      blobClient.downloadToBuffer(),
      blobClient.getProperties(),
    ])

    res.set('Content-Type', properties.contentType || 'application/octet-stream')
    return res.status(StatusCodes.OK).send(buffer)
  } catch (err) {
    next(err)
  }
}

export const getMyMediaList = async (
  req: Request<{ mediaId: string }>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const userId = req.user?.id
    if (!mongoose.isValidObjectId(userId))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const media = await mediaService.getMediaOfUser(new mongoose.Types.ObjectId(userId), {
      created: true,
      contentType: { $type: 'string', $ne: '' },
    })

    const apiUrl = getApiUrl()
    return createResponse(res, StatusCodes.OK, {
      media: media.flatMap((m) => {
        const { contentType, created, uuid } = m
        if (!contentType || !created) return []

        const extension = contentType.split('/')[1]
        return {
          ...m.toObject(),
          owner: undefined,
          url: `${apiUrl}/media/my/${uuid}.${extension}`,
        }
      }),
    })
  } catch (err) {
    next(err)
  }
}

export const deleteMyMedia = async (
  req: Request<{ mediaId: string }>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const userId = req.user?.id
    const { mediaId } = req.params
    if (!mediaId) return createResponse(res, StatusCodes.BAD_REQUEST, ReasonPhrases.BAD_REQUEST)

    if (!mongoose.isValidObjectId(userId))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const media = await mediaService.deleteMediaByUuid(mediaId, {
      owner: new mongoose.Types.ObjectId(userId),
    })
    if (!media) return createResponse(res, StatusCodes.NOT_FOUND, ReasonPhrases.NOT_FOUND)
    const blobClient = blobStorageService.getBlobClientFor(
      'AZURE_CLOUD_MEDIA_CONTAINER_NAME',
      mediaId,
    )
    await blobClient.deleteIfExists()
    return createResponse(res, StatusCodes.OK, ReasonPhrases.OK)
  } catch (err) {
    next(err)
  }
}

export const updateMyMediaMetadata = async (
  req: TypedRequest<Partial<MediaSchema>, { mediaId: string }>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const userId = req.user?.id
    const { mediaId } = req.params
    if (!mediaId) return createResponse(res, StatusCodes.BAD_REQUEST, ReasonPhrases.BAD_REQUEST)

    if (!mongoose.isValidObjectId(userId))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    if (!req.body) return createResponse(res, StatusCodes.BAD_REQUEST, ReasonPhrases.BAD_REQUEST)

    const { owner, contentType, created, uuid } = req.body
    if ([owner, contentType, created, uuid].some((v) => v !== undefined))
      return createResponse(res, StatusCodes.BAD_REQUEST, ReasonPhrases.BAD_REQUEST)

    const media = await mediaService.updateMediaByUuid(mediaId, req.body, {
      owner: new mongoose.Types.ObjectId(userId),
    })
    if (!media) return createResponse(res, StatusCodes.NOT_FOUND, ReasonPhrases.NOT_FOUND)
    return createResponse(res, StatusCodes.OK, { media })
  } catch (err) {
    next(err)
  }
}
