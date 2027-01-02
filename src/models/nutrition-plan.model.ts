import mongoose from 'mongoose'
const schema = new mongoose.Schema(
  {
    owner: { type: String, required: true, index: true },
    fingerprint: { type: String, required: true },
    sessions: [String],
    context: mongoose.Schema.Types.Mixed,
    recommendation: mongoose.Schema.Types.Mixed,
    consentVersion: String,
  },
  { timestamps: true },
)
schema.index({ owner: 1, fingerprint: 1 }, { unique: true })
export const NutritionPlan = mongoose.model('NutritionPlan', schema)
