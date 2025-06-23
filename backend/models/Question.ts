// src/models/Question.ts
import mongoose, { Schema } from 'mongoose';
import { QuestionTypes } from '../utils/constants';

const questionSchema = new Schema(
  {
    surveyId: { type: Schema.Types.ObjectId, ref: 'Survey', required: true },
    text: { type: String, required: true },
    type: { type: String, enum: QuestionTypes, required: true },
    IsRequired: { type: Boolean, default: false },
    options: [{ type: Schema.Types.ObjectId, ref: 'Option' }],
  },
  { timestamps: true }
);


export default mongoose.model('Question', questionSchema);