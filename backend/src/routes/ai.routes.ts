import { Router } from 'express';
import { analyzeRoutine } from '../controllers/ai.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.post('/analyze-routine', authenticateToken, analyzeRoutine);

export default router;
