import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import questionRoutes from './routes/questionRoutes';
import MultiChoiceRoutes from "./routes/multiChoiceRoutes"
import express from "express";
import StarRatingRoutes from "./routes/StarRatingRoutes"; // This must be a ROUTER
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000; // Use environment variable for PORT

app.use(cors());
app.use(bodyParser.json());

// Routes
app.use('/api/questions', questionRoutes);
app.use('/api/survey', MultiChoiceRoutes); // Add survey routes
app.use("/api/rating", StarRatingRoutes);

const dbUrl = process.env.DB_URL;
if (!dbUrl) {
  throw new Error('DB_URL not found in .env');
}

mongoose
  .connect(dbUrl)
  .then(() => console.log('MongoDB connected'))
  .catch((err: unknown) => console.error('DB Error:', err));

app.listen(PORT, () => {
  console.log(`🚀 Server is running at http://localhost:${PORT}`);
});