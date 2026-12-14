import mongoose from 'mongoose'

import type { InferSchemaType } from 'mongoose'

const mediaSchema = new mongoose.Schema({
  owner: {
    type: mongoose.SchemaTypes.ObjectId,
    required: true,
  },
  contentType: { type: String },
  uuid: { type: String, required: true },
  created: { type: Boolean, default: false },
  mimeType: { type: String },
  lift: { type: String, trim: true },
  weight: { type: Number, min: 0 },
  bodyWeight: { type: Number, min: 0 },
  reps: { type: Number, min: 0 },
  rpe: { type: Number, min: 1, max: 10 },
  date: { type: Date, default: Date.now },
})

export type MediaSchema = InferSchemaType<typeof mediaSchema>

export const Media = mongoose.model('Media', mediaSchema)
