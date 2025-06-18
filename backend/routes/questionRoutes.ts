// src/routes/questionRoutes.ts
import { Router } from 'express';
import { getQuestions, createQuestion, updateQuestion, deleteQuestion } from '../controllers/questionController';

const router = Router();

router.get('/:surveyId/questions', getQuestions);
router.post('/:surveyId/questions', createQuestion);
router.put('/:surveyId/questions/:questionId', updateQuestion);
router.delete('/:surveyId/questions/:questionId', deleteQuestion);

export default router;