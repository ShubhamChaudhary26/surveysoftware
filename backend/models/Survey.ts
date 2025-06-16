import mongoose, { Document, Schema } from 'mongoose';
import { QuestionSchema, IQuestion } from './Question';

export interface ISurvey extends Document {
  title: string;
  description: string;
  createdBy: mongoose.Types.ObjectId;
  questions: IQuestion[];
}

const SurveySchema: Schema<ISurvey> = new Schema({
  title: { type: String, required: true },
  description: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questions: { type: [QuestionSchema], default: [] },
});

export default mongoose.model<ISurvey>('Survey', SurveySchema);
