import mongoose, { Document, Schema } from "mongoose";

export default interface IStarRating extends Document {
  surveyId: string;
  rating: number;
  comment?: string;
  name?: string;
  email?: string;
  category?: string;
  userId?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const StarRatingSchema = new Schema<IStarRating>(
  {
    surveyId: { type: String, required: true },
    rating: { type: Number, required: true },
    comment: { type: String },
    name: { type: String },
    email: { type: String },
    category: { type: String },
    userId: { type: String },
    createdAt: {
  type: Date,
  default: Date.now,
}
  },
);

export const StarRating = mongoose.model<IStarRating>("StarRating", StarRatingSchema);

