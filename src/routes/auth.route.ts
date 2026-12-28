/**
 * Authentication Routes (/auth)
 *
 * - POST /auth/login    : Local email & password login
 * - POST /auth/google   : Google OAuth 2.0 sign-in & sign-up
 * - PATCH /auth/password: Update authenticated user's password
 */
import { Router } from 'express'

import { googleAuth, login, updatePassword } from '../controllers/auth.controller'
import { protect } from '../middlewares/auth.middleware'

const router = Router()

router.post('/login', login)
router.post('/google', googleAuth)
router.patch('/password', protect, updatePassword)

export default router
