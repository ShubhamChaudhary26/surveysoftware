import express from 'express';
import {
  createOption,
  getOptionsByQuestion,
  getOptionById,
  updateOption,
  deleteOption,
} from '../controllers/optioncontroller';

const router = express.Router();

router.post('/', createOption);
router.get('/question/:questionId', getOptionsByQuestion);
router.get('/:id', getOptionById);
router.put('/:id', updateOption);
router.delete('/:id', deleteOption);

export default router;