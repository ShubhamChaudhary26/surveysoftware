import mongoose, { Schema, Document, Types } from 'mongoose';

interface IInputOption {
  label: string;
  value: string;
}

export interface IOption extends Document {
  _id: Types.ObjectId;
  questionId: Types.ObjectId;
  input: IInputOption[];
  min: number;
  max: number;
  selected: boolean;
  followUpResponse: string;
  isCustom: boolean;
  rating?: number;
}

const inputOptionSchema = new Schema<IInputOption>(
  {
    label: { 
      type: String, 
      required: [true, 'Label is required'], 
      trim: true 
    },
    value: { 
      type: String, 
      required: [true, 'Value is required'], 
      trim: true 
    },
  },
  { _id: false }
);

const optionSchema = new Schema<IOption>(
  {
    questionId: { 
      type: Schema.Types.ObjectId, 
      ref: 'Question', 
      required: [true, 'Question ID is required'] 
    },
    input: { 
      type: [inputOptionSchema], 
      required: [true, 'Input array is required'],
      validate: {
        validator: (value: IInputOption[]) => Array.isArray(value) && value.length > 0,
        message: 'Input must be a non-empty array of label/value pairs'
      }
    },
    min: { type: Number, default: 1 },
    max: { type: Number, default: 5 },
    selected: { type: Boolean, default: false },
    followUpResponse: { type: String, default: '' },
    isCustom: { type: Boolean, default: false },
    rating: { type: Number, default: null },
  },
  { 
    timestamps: true,
    validateBeforeSave: true
  }
);

// Optional pre-save check (already covered by schema validation)
optionSchema.pre('save', function (next) {
  if (this.isModified('input') && (!this.input || this.input.length === 0)) {
    next(new Error('Input array cannot be empty'));
  } else {
    next();
  }
});

export default mongoose.model<IOption>('Option', optionSchema);
