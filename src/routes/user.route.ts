import { Router } from 'express'

import {
  completeOnboarding,
  createUser,
  deleteMe,
  deleteUser,
  getMe,
  getMyGoals,
  getMyPreferences,
  getUser,
  getUsers,
  updateMe,
  updateMyGoals,
  updateMyPreferences,
  updateUser,
} from '../controllers/user.controller'
import { adminProtected, protect } from '../middlewares/auth.middleware'

const router = Router()

router.get('/', protect, adminProtected, getUsers)
router.post('/', createUser)
router.patch('/', protect, adminProtected, updateUser)
router.get('/me', protect, getMe)
router.patch('/me', protect, updateMe)
router.post('/me/onboarding', protect, completeOnboarding)
router.get('/me/preferences', protect, getMyPreferences)
router.patch('/me/preferences', protect, updateMyPreferences)
router.get('/me/goals', protect, getMyGoals)
router.put('/me/goals', protect, updateMyGoals)
router.delete('/me', protect, deleteMe)
router.get('/:id', protect, adminProtected, getUser)
router.patch('/:id', protect, adminProtected, updateUser)
router.delete('/:id', protect, adminProtected, deleteUser)

export default router
