import express, { Express, Request, Response, NextFunction } from 'express';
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
app.use(cors({
  origin: 'http://localhost:3000', // or 'http://localhost:5173' for Vite
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type'],
}));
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
    serverSelectionTimeoutMS: 30000,
  })
  .then(() => {
    console.log('Connected to MongoDB Atlas');
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error.message, error.stack);
  });

// Log all requests
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`➡️ Incoming ${req.method} request to ${req.url}`);
  next();
});

// Routes
app.use('/api/surveys', surveyRoutes);
app.use('/api/surveys', questionRoutes);
app.use('/api/surveys', optionRoutes); // Mount optionRoutes under /api/surveys
app.use('/api/answers', answerRoutes);

// Handle unknown routes
app.use((req: Request, res: Response) => {
  res.status(404).json({ message: 'Route not found' });
});

// Global error handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Server error:', err.stack);
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});