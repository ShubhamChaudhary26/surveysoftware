import { Types } from 'mongoose';

export interface ISurvey {
  name: string;
  description?: string;
  questions: Types.ObjectId[];
  isPublished: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}