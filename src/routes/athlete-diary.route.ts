import { Router } from 'express'

import { getDiary, saveDiary } from '../controllers/athlete-diary.controller'
import { protect } from '../middlewares/auth.middleware'

const router = Router()

router.use(protect)
router.get('/', getDiary)
router.put('/', saveDiary)

export default router
