import { Router } from 'express'

import { getEquipmentOptions } from '../controllers/equipmentList.controller'
import { getPeriodization, proxyPeriodization } from '../controllers/periodization.controller'

import programRouter from './program.route'

const router = Router()

// Service information and health
router.get('/', getPeriodization)

// Periodization API endpoints
router.get('/training-dashboard', proxyPeriodization)

router.post('/generate-plan', proxyPeriodization)
router.post('/generate-candidates', proxyPeriodization)
router.post('/workout-feedback', proxyPeriodization)
router.post('/complete-week', proxyPeriodization)
router.get('/options', getEquipmentOptions)
router.use('/programs', programRouter)

export default router
