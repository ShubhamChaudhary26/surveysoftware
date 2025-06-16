import mongoose, { Schema } from 'mongoose';

export interface IOption {
  _id?: string;
  label: string;
  value: string | number;
  inputType: 'text' | 'number' | 'date' | string;
}

export const OptionSchema = new Schema<IOption>({
  label: { type: String, required: true },
  value: { type: Schema.Types.Mixed, required: true },
  inputType: { type: String, required: true },
});
