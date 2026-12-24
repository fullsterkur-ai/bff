import { Router } from 'express'

import { getEquipmentOptions } from '../controllers/equipmentList.controller'
import { getPeriodization, proxyPeriodization } from '../controllers/periodization.controller'
import { protect } from '../middlewares/auth.middleware'

import programRouter from './program.route'

const router = Router()

// Service information and health
router.get('/', getPeriodization)

// Periodization API endpoints
router.post('/generate-plan', protect, proxyPeriodization)
router.post('/generate-candidates', protect, proxyPeriodization)
router.post('/workout-feedback', protect, proxyPeriodization)
router.post('/complete-week', protect, proxyPeriodization)
router.get('/options', protect, getEquipmentOptions)
router.use('/programs', protect, programRouter)

export default router
