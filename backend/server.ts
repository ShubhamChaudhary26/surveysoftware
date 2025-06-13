import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import questionRoutes from './routes/questionRoutes';

dotenv.config();

const app = express();
const PORT = 5000;

app.use(cors());
app.use(bodyParser.json());

const dbUrl = process.env.DB_URL;
if (!dbUrl) {
  throw new Error('DB_URL not found in .env');
}

mongoose.connect(dbUrl, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
} as mongoose.ConnectOptions)
.then(() => console.log(' MongoDB connected'))
.catch((err: unknown) => console.error(' DB Error:', err));

app.use('/api/questions', questionRoutes);

app.listen(PORT, () => {
  console.log(`🚀 Server is running at http://localhost:${PORT}`);
});
