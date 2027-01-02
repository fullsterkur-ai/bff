import { Router } from 'express'

import {
  evaluateTeqs,
  evaluateTiming,
  getCurrentEnvironment,
  getEnvironmentNutritionHealth,
} from '../controllers/environment-nutrition.controller'
import { protect } from '../middlewares/auth.middleware'

const router = Router()

router.get('/health', getEnvironmentNutritionHealth)
router.get('/environment/current', protect, getCurrentEnvironment)
router.post('/teqs/evaluate', protect, evaluateTeqs)
router.post('/timing/evaluate', protect, evaluateTiming)

export default router
