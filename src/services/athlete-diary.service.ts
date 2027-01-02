import { AthleteDiary } from '../models/athlete-diary.model'
import { User } from '../models/user.model'

import type mongoose from 'mongoose'

export type DiaryData = Record<string, unknown>

const isDuplicateKey = (error: unknown): boolean => (error as { code?: number }).code === 11000

const getDiary = async (
  owner: mongoose.Types.ObjectId,
): Promise<{ revision: number; data: DiaryData }> => {
  const diary = await AthleteDiary.findOne({ owner }).lean()
  const data = (diary?.data ?? {}) as DiaryData

  // Start from the weight given at onboarding until one is logged in the diary.
  if (data.bodyWeightKg === undefined) {
    const user = await User.findById(owner).select('weight').lean()
    if (typeof user?.weight === 'number') data.bodyWeightKg = user.weight
  }
  return { revision: diary?.revision ?? 0, data }
}

/** Saves the diary and returns the new revision, or null when it was changed on another device. */
const saveDiary = async (
  owner: mongoose.Types.ObjectId,
  revision: number,
  data: DiaryData,
): Promise<number | null> => {
  if (revision > 0) {
    const diary = await AthleteDiary.findOneAndUpdate(
      { owner, revision: { $eq: revision } },
      { $set: { data }, $inc: { revision: 1 } },
      { returnDocument: 'after' },
    )
    return diary?.revision ?? null
  }

  try {
    const diary = await AthleteDiary.create({ owner, revision: 1, data })
    return diary.revision
  } catch (error) {
    if (isDuplicateKey(error)) return null
    throw error
  }
}

export default { getDiary, saveDiary }
