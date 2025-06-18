// src/models/Option.ts
import mongoose, { Schema, Document, Types } from 'mongoose';

// 👇 Input option type (no other change)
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
}

// 👇 Subschema for input array
const inputOptionSchema = new Schema<IInputOption>(
  {
    label: { type: String, required: true },
    value: { type: String, required: true }
  },
  { _id: false }
);

// 👇 Main option schema — no change except input field
const optionSchema = new Schema<IOption>(
  {
    questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
    input: { type: [inputOptionSchema], required: true },
    min: { type: Number },
    max: { type: Number },
    selected: { type: Boolean, default: false },
    followUpResponse: { type: String, default: '' },
    isCustom: { type: Boolean, default: false }
  },
  { timestamps: true }
);



export default mongoose.model<IOption>('Option', optionSchema);
