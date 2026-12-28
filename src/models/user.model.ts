/**
 * User Mongoose Model
 *
 * Defines the athlete/coach/admin account schema, preferences, and authentication
 * fields supporting both local email/password accounts and Google OAuth 2.0 sign-in.
 */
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
      unique: [true, 'Username is already taken'],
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
    onboarded: {
      type: Boolean,
      default: false,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      default: 'other',
      message: 'Invalid gender',
    },
    weight: {
      type: Number,
      min: 10,
      max: 300,
      message: 'Invalid weight',
    },
    height: {
      type: Number,
      min: 10,
      max: 300,
      message: 'Invalid height',
    },
    birthdate: {
      type: Date,
      validate: [
        {
          validator(value: Date) {
            if (!value) return true // skip validation if empty
            return value <= new Date()
          },
          message: 'Birthdate cannot be in the future',
        },
        {
          validator(value: Date) {
            if (!value) return true // skip validation if empty
            const minDate = new Date()
            minDate.setFullYear(minDate.getFullYear() - 120)
            return value >= minDate
          },
          message: 'Birthdate is not valid (exceeds 120 years ago)',
        },
      ],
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
    // Password hash is required only for local accounts; Google OAuth users authenticate via Google tokens
    password: {
      type: String,
      required(this: { authProvider?: string }) {
        return this.authProvider !== 'google'
      },
    },
    // Unique Google account subject ID ("sub") linked when signing in with Google OAuth
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    // Tracks whether the account was originally created via local credentials or Google OAuth
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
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
