import mongoose, { Schema } from 'mongoose';
import { IOption, OptionSchema } from './Option';

export interface IQuestion {
  _id?: string;
  questionId: string;
  text: string;
  type: 'single_choice' | 'multiple_choice' | 'open' | 'slider' | string;
  variable: string;
  scale?: {
    min: number;
    max: number;
  };
  isRequired: boolean;
  options?: IOption[];
}

export const QuestionSchema = new Schema<IQuestion>({
  questionId: { type: String, required: true },
  text: { type: String, required: true },
  type: { type: String, required: true },
  variable: { type: String },
  scale: {
    min: { type: Number },
    max: { type: Number },
  },
  isRequired: { type: Boolean, default: false },
  options: { type: [OptionSchema], default: [] },
});
