// src/models/Response.ts
import mongoose, { Schema } from 'mongoose';

const responseSchema = new Schema(
  {
    surveyId: {
      type: Schema.Types.ObjectId,
      ref: 'Survey',
      required: [true, 'Survey ID is required'],
    },
    questionId: {
      type: Schema.Types.ObjectId,
      ref: 'Question',
      required: [true, 'Question ID is required'],
    },
    optionId: {
      type: Schema.Types.ObjectId,
      ref: 'Option',
      default: null,
    },
    respondentId: {
      type: String,
      default: 'respondent',
      trim: true,
    },
    answerText: {
      type: [String],
      default: null,
    },
  },
  { timestamps: true }
);


export default mongoose.model('Response', responseSchema);