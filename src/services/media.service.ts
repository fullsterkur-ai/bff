import { Media } from '../models/media.model'

import blobStorageService from './blob-storage.service'

import type { MediaSchema } from '../models/media.model'
import type mongoose from 'mongoose'

const getMediaOfUser = async (
  userId: mongoose.Types.ObjectId,
  filter: mongoose.QueryFilter<MediaSchema> = {},
): Promise<InstanceType<typeof Media>[]> => {
  const media = await Media.find({ owner: userId, ...filter })
  return media
}

const getMediaForUserWithUUID = async (
  userId: mongoose.Types.ObjectId,
  uuid: string,
): Promise<MediaSchema> => {
  const media = (await Media.findOne({ owner: userId, uuid })) as MediaSchema
  return media
}

const createMediaForUser = async (
  userId: mongoose.Types.ObjectId,
  uuid: string,
): Promise<MediaSchema> => {
  const media = new Media({ owner: userId, uuid })
  await media.save()
  return media
}

const completeMediaUpload = async (uuid: string): Promise<void> => {
  await Media.findOneAndUpdate({ uuid }, { $set: { created: true } })
}

const updateMediaByUuid = async (
  uuid: string,
  update: Partial<MediaSchema>,
  filter?: mongoose.QueryFilter<MediaSchema>,
): Promise<MediaSchema> => {
  const media = await Media.findOneAndUpdate({ uuid, ...filter }, update, {
    runValidators: true,
    returnDocument: 'after',
  })
  return media as MediaSchema
}

const deleteMediaByUuid = async (
  uuid: string,
  filter: mongoose.QueryFilter<MediaSchema>,
): Promise<MediaSchema> => {
  const media = await Media.findOneAndDelete({ uuid, ...filter })
  const blobClient = blobStorageService.getBlobClientFor('AZURE_CLOUD_MEDIA_CONTAINER_NAME', uuid)
  await blobClient.deleteIfExists()
  return media as MediaSchema
}

export default {
  createMediaForUser,
  getMediaOfUser,
  getMediaForUserWithUUID,
  completeMediaUpload,
  updateMediaByUuid,
  deleteMediaByUuid,
}
