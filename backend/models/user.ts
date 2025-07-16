import mongoose from 'mongoose';

export interface IUser extends mongoose.Document {
  email: string;
  username?: string;
  role: 'Admin' | 'Manager' | 'Creator' | 'Respondent';
  termsAgreed?: boolean;
  newsletterOptIn?: boolean;
  isSubscribed?: boolean;
  otp?: string;
  otpExpires?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new mongoose.Schema<IUser>(
  {
    username: {
      type: String,
      trim: true,
      minlength: 3,
      maxlength: 50,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please use a valid email address'],
    },
    role: {
      type: String,
      enum: ['Admin', 'Manager', 'Creator', 'Respondent'],
      default: 'Respondent',
    },    
    otp: String,
    otpExpires: Date,
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', UserSchema);
