import { Router } from 'express'

import {
  completeMediaUpload,
  createMediaUploadUrl,
  deleteMyMedia,
  getMyMedia,
  getMyMediaList,
} from '../controllers/media.controller'
import { protect } from '../middlewares/auth.middleware'

const router = Router()

router.post('/upload/url', protect, createMediaUploadUrl)
router.put('/upload/complete', protect, completeMediaUpload)
router.get('/my', protect, getMyMediaList)
router.get('/my/:mediaId', protect, getMyMedia)
router.delete('/my/:mediaId', protect, deleteMyMedia)

export default router
