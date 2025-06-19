import { Router } from 'express';
import { createOptions } from '../controllers/optioncontroller';

const router = Router();

router.post('/:surveyId/questions/:questionId/options', createOptions);

export default router;