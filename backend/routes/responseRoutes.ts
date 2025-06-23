import express from 'express';
import {
  createResponse,
  getResponses,
  getResponseById,
  updateResponse,
  deleteResponse,
} from '../controllers/responseController';

const router = express.Router();

router.post('/', createResponse);
router.get('/survey/:surveyId', getResponses);
router.get('/question/:questionId', getResponses);
router.get('/:id', getResponseById);
router.put('/:id', updateResponse);
router.delete('/:id', deleteResponse);

export default router;