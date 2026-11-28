import { Router } from 'express'

import { getLiftAnalyzer, initiateAnalyzis } from '../controllers/lift-analyzer.controller'

const router = Router()

router.get('/', getLiftAnalyzer)
router.post('/initiate', initiateAnalyzis)

export default router
