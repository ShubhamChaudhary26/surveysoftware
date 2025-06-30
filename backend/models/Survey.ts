import mongoose, { Schema, model } from 'mongoose';
import { ISurvey } from '../interfaces/ISurvey';

const surveySchema = new Schema<ISurvey>(
  {
    name: { type: String, required: true },
    description: { type: String },
    questions: [{ type: Schema.Types.ObjectId, ref: 'Question' }],
    // isPublished: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default model<ISurvey>('Survey', surveySchema);