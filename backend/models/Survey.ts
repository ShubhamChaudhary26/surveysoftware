import mongoose, { Schema, Document, model } from 'mongoose';

interface ISurvey extends Document {
  surveyId: string;
  title: string;
  description: string;
  questions: Array<{
    type: string;
    name: string;
    title: string;
    required?: boolean;
    choices?: Array<{ value: string; imageUrl?: string }>;  // Updated for image support in options
    imageUrl?: string;  // New field for question-level image
    goTo?: Map<string, string>;
    visibleIf?: {
      question: string;
      value?: any;
      operator?: 'equals' | 'notEquals' | 'contains' | 'valueExists';
    };
    rows?: string[];
    columns?: string[];
    columnsFrom?: string;
    choicesPerCell?: string[];
    rankingOptions?: string[];
    constantSumItems?: string[];
    constantSumTotal?: number;
    draggableItems?: string[];
    dropTargets?: string[];
    allowFileUpload?: boolean;
    accept?: string;
    maxSize?: number;
  }>;
  status: 'draft' | 'active' | 'published' | 'responses' | 'completed';
  createdAt: Date;
}

const SurveySchema: Schema = new Schema({
  surveyId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  questions: [
    {
      type: { type: String, required: true },
      name: { type: String, required: true },
      title: { type: String, required: true },
      required: { type: Boolean },
      choices: [{ value: String, imageUrl: String }],  // Updated for image support
      imageUrl: { type: String },  // New field for question image
      goTo: { type: Map, of: String },
      visibleIf: {
        question: String,
        value: Schema.Types.Mixed,
        operator: { type: String, enum: ['equals', 'notEquals', 'contains', 'valueExists'] },
      },
      rows: [{ type: String }],
      columns: [{ type: String }],
      columnsFrom: String,
      choicesPerCell: [{ type: String }],
      rankingOptions: [{ type: String }],
      constantSumItems: [{ type: String }],
      constantSumTotal: Number,
      draggableItems: [{ type: String }],
      dropTargets: [{ type: String }],
      allowFileUpload: { type: Boolean },
      accept: { type: String },
      maxSize: { type: Number },
    },
  ],
  status: {
    type: String,
    enum: ['draft', 'active', 'published', 'responses', 'completed'],
    default: 'draft',
  },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Survey || model<ISurvey>('Survey', SurveySchema);
