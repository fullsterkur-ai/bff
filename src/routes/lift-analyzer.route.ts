import { Router } from 'express'

import {
  analyzeFootage,
  getAnalysis,
  getLiftAnalyzer,
} from '../controllers/lift-analyzer.controller'
import { protect } from '../middlewares/auth.middleware'

const router = Router()

router.get('/', getLiftAnalyzer)
router.post('/analyze', protect, analyzeFootage)
router.get('/analysis/:analysisId', protect, getAnalysis)

export default router
