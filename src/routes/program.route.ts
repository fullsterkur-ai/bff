import { Router } from 'express'

import {
  createProgram,
  deleteProgram,
  getProgram,
  getPrograms,
  updateProgram,
} from '../controllers/program.controller'
import { protect, requireRoles } from '../middlewares/auth.middleware'
import { requireProgramManager } from '../middlewares/program.middelware'
import { UserRole } from '../models/user.model'

const router = Router()

// All program routes require authentication.
router.use(protect)

// Browsing programs.
router.get('/', getPrograms)
router.get('/:id', getProgram)

// Only coaches and admins can manage programs.
const expertAccess = requireRoles([UserRole.COACH, UserRole.ADMIN], 'one')

router.post('/', expertAccess, createProgram)
router.put('/:id', expertAccess, requireProgramManager, updateProgram)
router.delete('/:id', expertAccess, requireProgramManager, deleteProgram)

export default router
