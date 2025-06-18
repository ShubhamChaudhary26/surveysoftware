// src/models/Question.ts
import mongoose, { Schema, Document, Types } from 'mongoose';
import { timeStamp } from 'node:console';
import { QuestionTypes, QuestionType } from '.././utils/constants';


export interface IQuestion extends Document {
  _id: Types.ObjectId;
  surveyId: Types.ObjectId;
  // userId: Types.ObjectId;
  text: string;
  type: QuestionType;
  required: boolean;
  options: Types.ObjectId[];
}

const questionSchema = new Schema<IQuestion>({
  surveyId: { type: Schema.Types.ObjectId, ref: 'Survey', required: true },
  // userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true },
  type: { type: String, enum: QuestionTypes, required: true },
  required: { type: Boolean, default: false },
  options: [{ type: Schema.Types.ObjectId, ref: 'Option' }],
},
{timestamps:true});

// questionSchema.index({ surveyId: 1 });

export default mongoose.model<IQuestion>('Question', questionSchema);