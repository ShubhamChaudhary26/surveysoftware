// src/server.ts
import express, { Express } from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import surveyRoutes from './routes/surveyRoutes';
import questionRoutes from './routes/questionRoutes';
import optionRoutes from './routes/optionRoute';
import answerRoutes from './routes/answerRoute';
import dotenv from 'dotenv';

// Load .env file
dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const DB_URL = process.env.DB_URL;
if (!DB_URL) {
  console.error('DB_URL not defined in .env file');
  process.exit(1);
}

mongoose
  .connect(DB_URL, {
    autoIndex: true,
    serverSelectionTimeoutMS: 30000, // Increase timeout to 30s
  })
  .then(() => {
    console.log('Connected to MongoDB Atlas');
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error.message, error.stack);
  });

// Routes
app.use('/api/surveys', surveyRoutes);
app.use('/api/questions', questionRoutes); // Separated routes
app.use('/api/options', optionRoutes);
app.use('/api/answers', answerRoutes);

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});