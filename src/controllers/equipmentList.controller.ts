import EquipmentOption from '../models/equipmentOptions.model'

import type { Request, Response } from 'express'

export const getEquipmentOptions = async (_req: Request, res: Response): Promise<Response> => {
  try {
    // Retrieve equipment options from MongoDB.
    const equipment = await EquipmentOption.find().distinct('name')

    equipment.sort((a, b) => a.localeCompare(b))

    // Temporary hardcoded goals.
    const goals = ['Strength', 'Bodybuilding', 'Endurance', 'Fat loss']

    return res.status(200).json({
      success: true,
      goals,
      equipment,
    })
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve program options',
    })
  }
}
