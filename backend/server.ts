import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import surveyRoutes from './routes/surveyRoutes';
import questionRoutes from './routes/questionRoutes';
import optionRoutes from './routes/optionRoute';
import responseRoutes from './routes/responseRoutes';
import dotenv from 'dotenv';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type'],
}));
app.use(express.json());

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
  .then(() => console.log('Connected to MongoDB Atlas'))
  .catch((error) => console.error('MongoDB connection error:', error.message, error.stack));

app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`➡️ Incoming ${req.method} request to ${req.url}`);
  next();
});

app.use('/api/surveys', surveyRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/options', optionRoutes);
app.use('/api/responses', responseRoutes);

app.use((req: Request, res: Response) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Server error:', err.stack);
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});