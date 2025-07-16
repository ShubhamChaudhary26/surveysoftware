import mongoose, { Schema, Document } from "mongoose";
import { Survey } from "../interfaces/ISurvey";

interface ISurvey extends Survey, Document {}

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
      choices: [{ type: String }],
      goTo: { type: Object },
      visibleIf: {
        question: String,
        value: Schema.Types.Mixed,
        operator: String,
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
    },
  ],
  status: {
    type: String,
    enum: ["draft", "active", "published",'responses',"completed",],
    default: "draft",
  },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Survey || mongoose.model<ISurvey>("Survey", SurveySchema);