import { Router } from 'express'

import { proxyPeriodization } from '../controllers/periodization.controller'
import { protect } from '../middlewares/auth.middleware'

const router = Router()

// All program routes require authentication.
router.use(protect)

// Browsing programs.
router.get('/', proxyPeriodization)
router.get('/:id', proxyPeriodization)

router.post('/', proxyPeriodization)
router.put('/:id', proxyPeriodization)
router.delete('/:id', proxyPeriodization)

export default router
