import mongoose from 'mongoose'

export enum UserRole {
  USER = 'user',
  COACH = 'coach',
  ADMIN = 'admin',
}

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      minlength: [5, 'Name must be at least 5 characters long'],
      maxlength: [30, 'Name must be at most 30 characters long'],
      required: [true, 'Name is required'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: [true, 'Email already exists'],
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },
    focus: {
      type: String,
      enum: ['strength', 'hypertrophy', 'endurance', 'health'],
      default: 'health',
      message: 'Invalid focus',
    },
    experienceLevel: {
      type: Number,
      default: 0,
      min: 0,
      max: 4,
      message: 'Invalid experience level',
    },
    password: {
      type: String,
      required: true,
    },
    roles: {
      type: [String],
      enum: Object.values(UserRole),
      default: [UserRole.USER],
    },
    preferences: {
      language: {
        type: String,
        enum: {
          values: ['english'],
          message: 'Invalid language',
        },
        default: 'english',
      },
      minimumWeightIncrement: {
        type: Number,
        min: [0, 'Minimum weight cannot be negative'],
        default: 5.0,
        message: 'Invalid minimum weight',
      },
      measurements: {
        weight: {
          type: String,
          enum: {
            values: ['kg', 'lb', 'st'],
            message: 'Invalid weight unit',
          },
          default: 'kg',
        },
        distance: {
          type: String,
          enum: {
            values: ['m', 'ft'],
            message: 'Invalid distance unit',
          },
          default: 'm',
        },
      },
    },
  },
  {
    timestamps: true,
  },
)

export const User = mongoose.model('User', UserSchema)
