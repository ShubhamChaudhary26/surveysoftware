import mongoose, { Document, Schema } from 'mongoose';

export type UserRole = 'admin' | 'manager' | 'user' | 'respondent';

export interface IUser extends Document {
  name: string;
  email: string;
  role: UserRole;
}

const UserSchema: Schema<IUser> = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  role: {
    type: String,
    enum: ['admin', 'manager', 'user', 'respondent'],
    default: 'user',
    required: true,
  },
});

export default mongoose.model<IUser>('User', UserSchema);
