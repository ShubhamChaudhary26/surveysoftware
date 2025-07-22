import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import path from 'path';
import surveyRoutes from './routes/surveyRoutes';
import responsesRoute from './routes/responseRoutes';
import otpRoutes from './routes/otpRoutes';

const app = express();

app.use((req, res, next) => {
  console.log(`🔍 ${req.method} ${req.originalUrl}`, {
    params: req.params,
    body: req.body,
    files: req.files ? 'Files present' : 'No files'
  });
  next();
});

// Check required environment variables
if (!process.env.MONGO_URI) {
  console.error('Error: MONGO_URI is not defined in .env file');
  process.exit(1);
}
if (!process.env.EmailUser || !process.env.EmailPassword) {
  console.error('Error: EmailUser or EmailPassword is not defined in .env file');
  process.exit(1);
}
// New checks for BunnyCDN vars (add these to your .env file)
if (!process.env.BUNNYCDN_STORAGE_ZONE || !process.env.BUNNYCDN_STORAGE_ACCESS_KEY ||
    !process.env.BUNNYCDN_STORAGE_ENDPOINT || !process.env.BUNNYCDN_PULL_ZONE_HOSTNAME) {
  console.error('Error: BunnyCDN variables are not defined in .env file');
  process.exit(1);
}

// Middleware
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());
app.use('/Uploads', express.static(path.join(__dirname, 'Uploads')));

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// Routes
app.use('/api/surveys', surveyRoutes);
app.use('/api/responses', responsesRoute);
app.use('/api/otp', otpRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));