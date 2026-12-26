import mongoose, { Schema } from 'mongoose'
import { type Document } from 'mongoose'

export interface IEquipmentOption extends Document {
  name: string
}

const EquipmentOptionSchema = new Schema<IEquipmentOption>({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
})

export default mongoose.model<IEquipmentOption>(
  'EquipmentOption',
  EquipmentOptionSchema,
  'equipment_options',
)
