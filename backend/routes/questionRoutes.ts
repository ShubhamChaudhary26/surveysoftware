import express from 'express';
import {
  createQuestion,
  getQuestionsBySurvey,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
} from '../controllers/questionController';

const router = express.Router();

router.post('/', createQuestion);
router.get('/survey/:surveyId', getQuestionsBySurvey);
router.get('/:id', getQuestionById);
router.put('/:id', updateQuestion);
router.delete('/:id', deleteQuestion);

export default router;