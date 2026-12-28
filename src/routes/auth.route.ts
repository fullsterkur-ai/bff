import { Router } from 'express'

import { introspect, login, logout, refresh, updatePassword } from '../controllers/auth.controller'
import { protect } from '../middlewares/auth.middleware'

const router = Router()

router.post('/login', login)
router.post('/refresh', refresh)
router.post('/logout', logout)
router.post('/introspect', protect, introspect)
router.patch('/password', protect, updatePassword)

export default router
