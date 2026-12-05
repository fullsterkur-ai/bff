import { Router } from 'express'

import { getPeriodization, proxyPeriodization } from '../controllers/periodization.controller'

const router = Router()

// Service information and health
router.get('/', getPeriodization)

// Periodization API endpoints
router.get('/training-dashboard', proxyPeriodization)

router.post('/generate-plan', proxyPeriodization)
router.post('/generate-candidates', proxyPeriodization)
router.post('/workout-feedback', proxyPeriodization)
router.post('/complete-week', proxyPeriodization)

export default router
