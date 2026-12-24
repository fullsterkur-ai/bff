import { Router } from 'express'

import { getEquipmentOptions } from '../controllers/equipmentList.controller'
import { getPeriodization, proxyPeriodization } from '../controllers/periodization.controller'
import { protect } from '../middlewares/auth.middleware'

import programRouter from './program.route'
const router = Router()

// Service information and health
router.get('/', getPeriodization)
router.use(protect)
// Periodization API endpoints
router.get('/training-dashboard', proxyPeriodization)

router.post('/generate-plan', proxyPeriodization)
router.post('/generate-candidates', proxyPeriodization)
router.post('/workout-feedback', proxyPeriodization)
router.post('/complete-week', proxyPeriodization)
router.get('/options', getEquipmentOptions)
router.use('/programs', programRouter)
router.post('/accept-plan', proxyPeriodization)

// User programme management
router.get('/my-programmes', proxyPeriodization)
router.post('/my-programmes/create', proxyPeriodization)
router.get('/my-programmes/:id', proxyPeriodization)
router.delete('/my-programmes/:id', proxyPeriodization)

// Active programme
router.get('/active-programme', proxyPeriodization)
router.put('/active-programme/activate', proxyPeriodization)
router.post('/active-programme/complete-session', proxyPeriodization)
router.post('/generate-full-plan', proxyPeriodization)

export default router
