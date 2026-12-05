import mongoose from 'mongoose'
const schema = new mongoose.Schema(
  {
    owner: { type: String, required: true },
    sessionId: { type: String, required: true },
    actualSessionRpe: { type: Number, required: true, min: 0, max: 10 },
    observedAt: { type: Date, required: true },
    prediction: mongoose.Schema.Types.Mixed,
    predictionAvailability: String,
  },
  { timestamps: true },
)
schema.index({ owner: 1, sessionId: 1 }, { unique: true })
export const SessionEffort = mongoose.model('SessionEffort', schema)
