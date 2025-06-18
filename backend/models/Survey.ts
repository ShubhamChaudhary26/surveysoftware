// src/models/Survey.ts
import mongoose, { Schema, Document, Types } from 'mongoose';

interface ISurvey extends Document {
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
  questions: Types.ObjectId[];
}

const surveySchema = new Schema<ISurvey>({
  name: { type: String, required: true },
  description: { type: String },
  questions: [{ type: Schema.Types.ObjectId, ref: 'Question' }],
},{timestamps:true});

// surveySchema.index({ name: 1 });

export default mongoose.model<ISurvey>('Survey', surveySchema);