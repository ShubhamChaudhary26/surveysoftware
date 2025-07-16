import mongoose, { Schema, Document } from 'mongoose';

interface IResponse extends Document {
  surveyId: string;
  respondentId: string;
  answers: Map<string, any>;
  status: "completed";
  submittedAt: Date;
}

const ResponseSchema: Schema = new Schema({
  surveyId: { type: String, required: true },
  respondentId: { type: String, required: true },
  answers: { type: Map, of: Schema.Types.Mixed, required: true },
  status: {
    type: String,
    enum: ["completed"],
    default: "completed", // Set default to "completed"
    required: true,
  },
  submittedAt: { type: Date, default: Date.now },
});

export default mongoose.model<IResponse>('Response', ResponseSchema);