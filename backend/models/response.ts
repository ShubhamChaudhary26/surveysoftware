// models/Response.ts
import mongoose, { Schema, Document, Types } from 'mongoose';

interface IResponse extends Document {
  surveyId: Types.ObjectId;
  userEmail: string;
  answers: {
    questionId: Types.ObjectId;
    answer?: string;
    optionIds?: Types.ObjectId[];
    followUpResponses?: { optionId: Types.ObjectId; response: string }[];
  }[];
  submittedAt: Date;
}

const responseSchema = new Schema<IResponse>({
  surveyId: { type: Schema.Types.ObjectId, ref: 'Survey', required: true },
  userEmail: { type: String, required: true },
  answers: [
    {
      questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
      answer: { type: String }, // For LongAnswer
      optionIds: [{ type: Schema.Types.ObjectId, ref: 'Option' }], // For MultipleChoice
      followUpResponses: [
        {
          optionId: { type: Schema.Types.ObjectId, ref: 'Option' },
          response: { type: String },
        },
      ],
    },
  ],
  submittedAt: { type: Date, default: Date.now },
},{timestamps:true});

export default mongoose.model<IResponse>('Response', responseSchema);