import mongoose from 'mongoose'

const ProgramSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    goal: {
      type: String,
      required: true,
      enum: ['Strength', 'Bodybuilding', 'Endurance', 'Fat loss'],
    },
    level: {
      type: String,
      required: true,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
    },
    durationWeeks: {
      type: Number,
      required: true,
      min: 1,
      max: 52,
    },
    daysPerWeek: {
      type: Number,
      required: true,
      min: 1,
      max: 7,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    equipment: {
      type: String,
      required: true,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
)

export const Program = mongoose.model('Program', ProgramSchema)
