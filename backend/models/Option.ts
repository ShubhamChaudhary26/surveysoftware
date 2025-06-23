// src/models/Option.ts
import mongoose, { Schema } from 'mongoose';

export const inputOptionSchema = new Schema(
  {
    label: {
      type: String,
      required: [true, 'Label is required'],
      trim: true,
    },
    value: {
      type: String,
      required: [true, 'Value is required'],
      trim: true,
    },
    isSelected: {
      type: Boolean,
      default: false,
    },
    isVisible: {
      type: Boolean,
      default: true,
    },
    isRequired: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const optionSchema = new Schema(
  {
    questionId: {
      type: Schema.Types.ObjectId,
      ref: 'Question',
      required: [true, 'Question ID is required'],
    },
    input: {
      type: [inputOptionSchema],
      required: [true, 'Input array is required'],
      validate: {
        validator: (value: any[]) => Array.isArray(value) && value.length > 0,
        message: 'Input must be a non-empty array of label/value pairs',
      },
    },
    min: { type: Number, default: 1 },
    max: { type: Number, default: 5 },
  },
  { timestamps: true }
);


export default mongoose.model('Option', optionSchema);