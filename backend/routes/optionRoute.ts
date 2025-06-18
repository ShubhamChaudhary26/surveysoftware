// src/routes/optionRoutes.ts
import { Router } from 'express';
import { createOption } from '../controllers/optioncontroller';

const router = Router();

router.post('/:surveyId/questions/:questionId/options', createOption);

export default router;