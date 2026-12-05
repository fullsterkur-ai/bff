import { Router } from 'express'

import {
  evaluateTeqs,
  evaluateTiming,
  getCurrentEnvironment,
  getEnvironmentNutritionHealth,
} from '../controllers/environment-nutrition.controller'
import { foodPortions, searchFoods } from '../controllers/food-search.controller'
import {
  evaluateRecommendationPlan,
  exportResearch,
  getDiary,
  putDiary,
  recordResearch,
} from '../controllers/nutrition-diary.controller'
import { adminProtected, protect } from '../middlewares/auth.middleware'

const router = Router()

router.get('/foods/:id/portions', protect, foodPortions)
router.get('/foods', protect, searchFoods)
router.get('/health', getEnvironmentNutritionHealth)
router.get('/environment/current', protect, getCurrentEnvironment)
router.post('/teqs/evaluate', protect, evaluateTeqs)
router.post('/timing/evaluate', protect, evaluateTiming)

// C4: actionable recommendations, per-athlete diary sync, and backend-only research data
router.post('/recommendations/plan', protect, evaluateRecommendationPlan)
router.get('/diary', protect, getDiary)
router.put('/diary', protect, putDiary)
router.post('/research/records', protect, recordResearch)
router.get('/research/export', protect, adminProtected, exportResearch)

export default router
