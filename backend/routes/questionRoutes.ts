import express from 'express';
import {
  createQuestion,
  getQuestions,
  deleteQuestion,
  updateQuestion,
} from '../controllers/QuestionController';

const router = express.Router();

router.post('/', createQuestion);
router.get('/', getQuestions);
router.delete('/:id', deleteQuestion);
router.put('/:id', updateQuestion);

export default router;
