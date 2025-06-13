import mongoose, { Document, Schema } from 'mongoose';

export interface IQuestion extends Document {
  text: string;
}

const questionSchema = new Schema<IQuestion>({
  text: {
    type: String,
    required: true,
  },
});

const Question = mongoose.model<IQuestion>('Question', questionSchema);
export default Question;
