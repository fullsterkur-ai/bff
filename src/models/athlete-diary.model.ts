import mongoose from 'mongoose'

// One diary per user. The revision goes up on every save, so an old copy on
// another device cannot overwrite a newer one.
const AthleteDiarySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    revision: { type: Number, default: 0 },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
)

export const AthleteDiary = mongoose.model('AthleteDiary', AthleteDiarySchema)
