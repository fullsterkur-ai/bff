import mongoose from 'mongoose'

const RefreshTokenSchema = new mongoose.Schema({
  user: {
    type: mongoose.SchemaTypes.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  // only the hash is saved, so a leaked database does not leak usable tokens
  tokenHash: {
    type: String,
    required: true,
    unique: true,
  },
  // MongoDB deletes the document by itself after this date
  expiresAt: {
    type: Date,
    required: true,
    expires: 0,
  },
})

export const RefreshToken = mongoose.model('RefreshToken', RefreshTokenSchema)
