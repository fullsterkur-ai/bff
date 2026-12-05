import { Router } from 'express'

import { login, updatePassword } from '../controllers/auth.controller'
import { protect } from '../middlewares/auth.middleware'

const router = Router()

router.post('/login', login)
router.patch('/password', protect, updatePassword)

export default router
