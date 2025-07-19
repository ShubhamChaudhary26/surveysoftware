
import mongoose, { Schema, Document, model } from 'mongoose';

interface IResponse extends Document {
  surveyId: string;
  respondentId: string;
  uniqueidentifier: number;
  answers: Map<string, any>;
  status: "completed";
  submittedAt: Date;
}

const ResponseSchema: Schema = new Schema({
  surveyId: { type: String, required: true },
  respondentId: { type: String, required: true },
  uniqueidentifier: { type: Number, required: true },
  answers: { type: Map, of: Schema.Types.Mixed, required: true },
  status: {
    type: String,
    enum: ["Not Started","In Progress","completed"],
    default: "completed",
    required: true,
  },
  submittedAt: { type: Date, default: Date.now },
});

ResponseSchema.index({ surveyId: 1, uniqueidentifier: 1 }, { unique: true });

export default mongoose.models.Response || model<IResponse>('Response', ResponseSchema);
