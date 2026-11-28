import { Router } from 'express'

import {
  getLiftAnalyzer,
  initiateAnalyzis,
  processAnalysis,
} from '../controllers/lift-analyzer.controller'

const router = Router()

router.get('/', getLiftAnalyzer)
router.post('/initiate', initiateAnalyzis)
router.post('/process', processAnalysis)

export default router
