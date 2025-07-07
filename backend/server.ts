import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import surveyRoutes from './routes/surveyRoutes';
import responsesRoute from './routes/responseRoutes';

dotenv.config({ path: './.env' });

const app = express();

// Middleware
app.use(cors({ origin: 'http://localhost:3000' })); // Adjust to 5173 if using Vite
app.use(express.json()); // For JSON payloads
app.use('/Uploads', express.static(path.join(__dirname, 'Uploads')));

// Log MONGO_URI for debugging
console.log('MONGO_URI:', process.env.MONGO_URI);

if (!process.env.MONGO_URI) {
  console.error('Error: MONGO_URI is not defined in .env file');
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// Routes
app.use('/api/surveys', surveyRoutes);
app.use('/api/responses', responsesRoute);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));