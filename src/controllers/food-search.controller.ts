import axios from 'axios'

import createResponse from '../utils/createResponse'

import type { Request, Response } from 'express'

interface CatalogFood {
  id: string
  name: string
  category: 'Carbohydrates' | 'Protein' | 'Fats' | 'Fruits' | 'Vegetables'
  carbs: number
  protein: number
  fat: number
  servingGrams: number
  servingName: string
  keywords?: string
}

const COMMON_FOODS: CatalogFood[] = [
  // Carbohydrates
  {
    id: 'std:white-rice',
    name: 'White Rice (Cooked)',
    category: 'Carbohydrates',
    carbs: 28.2,
    protein: 2.7,
    fat: 0.3,
    servingGrams: 200,
    servingName: '1 cup / plate',
    keywords: 'rice bath samba keeri',
  },
  {
    id: 'std:red-rice',
    name: 'Red Rice (Cooked)',
    category: 'Carbohydrates',
    carbs: 25.6,
    protein: 2.8,
    fat: 0.8,
    servingGrams: 200,
    servingName: '1 cup / plate',
    keywords: 'red rice rathu bath brown',
  },
  {
    id: 'std:basmati-rice',
    name: 'Basmati Rice (Cooked)',
    category: 'Carbohydrates',
    carbs: 25.2,
    protein: 3.5,
    fat: 0.4,
    servingGrams: 200,
    servingName: '1 cup',
    keywords: 'basmati rice fried',
  },
  {
    id: 'std:oats',
    name: 'Rolled Oats (Dry)',
    category: 'Carbohydrates',
    carbs: 66.3,
    protein: 16.9,
    fat: 6.9,
    servingGrams: 50,
    servingName: '1/2 cup',
    keywords: 'oatmeal porridge breakfast',
  },
  {
    id: 'std:bread-white',
    name: 'Bread (White / Sandwich)',
    category: 'Carbohydrates',
    carbs: 49.0,
    protein: 9.0,
    fat: 3.2,
    servingGrams: 60,
    servingName: '2 slices',
    keywords: 'toast paan',
  },
  {
    id: 'std:bread-wholemeal',
    name: 'Brown / Whole Wheat Bread',
    category: 'Carbohydrates',
    carbs: 43.0,
    protein: 12.5,
    fat: 3.5,
    servingGrams: 60,
    servingName: '2 slices',
    keywords: 'brown bread wholegrain toast paan',
  },
  {
    id: 'std:kiribath',
    name: 'Kiribath (Milk Rice)',
    category: 'Carbohydrates',
    carbs: 31.5,
    protein: 3.1,
    fat: 6.4,
    servingGrams: 180,
    servingName: '2 pieces / 1 plate',
    keywords: 'kiribath milk rice lunu miris breakfast sri lankan',
  },
  {
    id: 'std:rice-and-curry',
    name: 'Rice and Curry (Sri Lankan Plate)',
    category: 'Carbohydrates',
    carbs: 26.0,
    protein: 5.5,
    fat: 3.8,
    servingGrams: 300,
    servingName: '1 plate',
    keywords: 'rice curry bath parippu dhal lunch dinner',
  },
  {
    id: 'std:roti',
    name: 'Pol Roti / Chapati',
    category: 'Carbohydrates',
    carbs: 46.0,
    protein: 8.5,
    fat: 7.5,
    servingGrams: 80,
    servingName: '2 rotis',
    keywords: 'pol roti rotti godamba chapati flatbread',
  },
  {
    id: 'std:hoppers',
    name: 'Hoppers (Appa)',
    category: 'Carbohydrates',
    carbs: 32.0,
    protein: 4.0,
    fat: 4.5,
    servingGrams: 120,
    servingName: '3 hoppers',
    keywords: 'appa aappa hopper bowl breakfast',
  },
  {
    id: 'std:egg-hopper',
    name: 'Egg Hopper (Biththara Appa)',
    category: 'Protein',
    carbs: 22.0,
    protein: 9.5,
    fat: 7.5,
    servingGrams: 95,
    servingName: '1 egg hopper',
    keywords: 'egg hopper biththara appa breakfast',
  },
  {
    id: 'std:pittu',
    name: 'Pittu (Steamed Rice & Coconut)',
    category: 'Carbohydrates',
    carbs: 34.0,
    protein: 4.2,
    fat: 5.8,
    servingGrams: 160,
    servingName: '1 cup / 2 pieces',
    keywords: 'pittu kurakkan red white coconut',
  },
  {
    id: 'std:kottu-chicken',
    name: 'Chicken Kottu Roti',
    category: 'Carbohydrates',
    carbs: 24.0,
    protein: 11.5,
    fat: 8.5,
    servingGrams: 320,
    servingName: '1 plate',
    keywords: 'kottu rotti roti chicken dinner',
  },
  {
    id: 'std:dhal-curry',
    name: 'Dhal Curry (Parippu)',
    category: 'Protein',
    carbs: 15.0,
    protein: 7.5,
    fat: 4.2,
    servingGrams: 150,
    servingName: '1 cup',
    keywords: 'parippu lentil dhal dal curry',
  },
  {
    id: 'std:string-hoppers',
    name: 'String Hoppers (Idiyappam)',
    category: 'Carbohydrates',
    carbs: 36.0,
    protein: 4.2,
    fat: 0.6,
    servingGrams: 150,
    servingName: '10 string hoppers',
    keywords: 'idiyappam indiappa',
  },
  {
    id: 'std:pasta',
    name: 'Pasta / Spaghetti (Cooked)',
    category: 'Carbohydrates',
    carbs: 30.9,
    protein: 5.8,
    fat: 0.9,
    servingGrams: 180,
    servingName: '1 bowl',
    keywords: 'macaroni noodles',
  },
  {
    id: 'std:noodles',
    name: 'Noodles (Cooked)',
    category: 'Carbohydrates',
    carbs: 25.0,
    protein: 4.5,
    fat: 2.1,
    servingGrams: 180,
    servingName: '1 bowl',
    keywords: 'egg noodles kottu',
  },
  {
    id: 'std:sweet-potato',
    name: 'Sweet Potato (Boiled)',
    category: 'Carbohydrates',
    carbs: 20.1,
    protein: 1.6,
    fat: 0.1,
    servingGrams: 150,
    servingName: '1 medium',
    keywords: 'bathala',
  },
  {
    id: 'std:potato',
    name: 'Potato (Boiled)',
    category: 'Carbohydrates',
    carbs: 17.5,
    protein: 2.0,
    fat: 0.1,
    servingGrams: 150,
    servingName: '1 medium',
    keywords: 'ala',
  },

  // Protein
  {
    id: 'std:chicken-breast',
    name: 'Chicken Breast (Cooked)',
    category: 'Protein',
    carbs: 0,
    protein: 31.0,
    fat: 3.6,
    servingGrams: 150,
    servingName: '1 breast fillet',
    keywords: 'chicken grilled boiled kukul mas',
  },
  {
    id: 'std:chicken-thigh',
    name: 'Chicken Curry / Thigh (Cooked)',
    category: 'Protein',
    carbs: 2.5,
    protein: 24.0,
    fat: 10.5,
    servingGrams: 150,
    servingName: '1 serving',
    keywords: 'chicken curry drumstick',
  },
  {
    id: 'std:eggs-boiled',
    name: 'Whole Eggs (Boiled / Fried)',
    category: 'Protein',
    carbs: 1.1,
    protein: 12.6,
    fat: 10.6,
    servingGrams: 100,
    servingName: '2 large eggs',
    keywords: 'egg omelette biththara',
  },
  {
    id: 'std:egg-whites',
    name: 'Egg Whites',
    category: 'Protein',
    carbs: 0.7,
    protein: 10.9,
    fat: 0.2,
    servingGrams: 130,
    servingName: '4 egg whites',
    keywords: 'egg white',
  },
  {
    id: 'std:whey-protein',
    name: 'Whey Protein Powder',
    category: 'Protein',
    carbs: 8.0,
    protein: 78.0,
    fat: 4.5,
    servingGrams: 32,
    servingName: '1 scoop',
    keywords: 'protein shake supplement isolate',
  },
  {
    id: 'std:tuna',
    name: 'Tuna / Fish (Cooked or Canned)',
    category: 'Protein',
    carbs: 0,
    protein: 28.0,
    fat: 1.5,
    servingGrams: 120,
    servingName: '1 fillet / can',
    keywords: 'fish malu kelawalla thalapath salmon',
  },
  {
    id: 'std:dhal',
    name: 'Dhal / Red Lentils (Cooked)',
    category: 'Protein',
    carbs: 20.1,
    protein: 9.0,
    fat: 2.5,
    servingGrams: 150,
    servingName: '1 cup',
    keywords: 'parippu lentils curry',
  },
  {
    id: 'std:chickpeas',
    name: 'Chickpeas / Kadala (Boiled)',
    category: 'Protein',
    carbs: 27.4,
    protein: 8.9,
    fat: 2.6,
    servingGrams: 150,
    servingName: '1 cup',
    keywords: 'kadala garbanzo',
  },
  {
    id: 'std:mung-beans',
    name: 'Green Gram / Mung Beans (Boiled)',
    category: 'Protein',
    carbs: 19.2,
    protein: 7.0,
    fat: 0.4,
    servingGrams: 150,
    servingName: '1 cup',
    keywords: 'mun eta green gram',
  },
  {
    id: 'std:beef-lean',
    name: 'Lean Beef (Cooked)',
    category: 'Protein',
    carbs: 0,
    protein: 26.0,
    fat: 10.0,
    servingGrams: 150,
    servingName: '1 serving',
    keywords: 'steak beef mas',
  },
  {
    id: 'std:yogurt-curd',
    name: 'Greek Yogurt / Curd',
    category: 'Protein',
    carbs: 4.0,
    protein: 9.5,
    fat: 4.0,
    servingGrams: 150,
    servingName: '1 cup',
    keywords: 'yogurt curd kiri',
  },
  {
    id: 'std:milk',
    name: 'Fresh Milk',
    category: 'Protein',
    carbs: 4.8,
    protein: 3.4,
    fat: 3.3,
    servingGrams: 250,
    servingName: '1 glass (250g)',
    keywords: 'milk dairy kiri',
  },
  {
    id: 'std:soya-meat',
    name: 'Soya Meat / Tofu (Cooked)',
    category: 'Protein',
    carbs: 9.0,
    protein: 16.5,
    fat: 4.5,
    servingGrams: 120,
    servingName: '1 cup',
    keywords: 'soy vegan vegetarian',
  },

  // Fats
  {
    id: 'std:peanut-butter',
    name: 'Peanut Butter',
    category: 'Fats',
    carbs: 20.0,
    protein: 25.0,
    fat: 50.0,
    servingGrams: 32,
    servingName: '2 tbsp',
    keywords: 'nut butter spread',
  },
  {
    id: 'std:peanuts',
    name: 'Roasted Peanuts',
    category: 'Fats',
    carbs: 16.1,
    protein: 25.8,
    fat: 49.2,
    servingGrams: 30,
    servingName: '1 handful',
    keywords: 'rata kadju nuts',
  },
  {
    id: 'std:almonds',
    name: 'Almonds / Cashew Nuts',
    category: 'Fats',
    carbs: 22.0,
    protein: 20.0,
    fat: 48.0,
    servingGrams: 30,
    servingName: '1 handful',
    keywords: 'cashews kaju nuts',
  },
  {
    id: 'std:avocado',
    name: 'Avocado',
    category: 'Fats',
    carbs: 8.5,
    protein: 2.0,
    fat: 14.7,
    servingGrams: 100,
    servingName: '1/2 medium',
    keywords: 'alipera',
  },
  {
    id: 'std:cheese',
    name: 'Cheddar / Slice Cheese',
    category: 'Fats',
    carbs: 1.3,
    protein: 24.9,
    fat: 33.1,
    servingGrams: 30,
    servingName: '1–2 slices',
    keywords: 'dairy',
  },

  // Fruits
  {
    id: 'std:banana',
    name: 'Banana',
    category: 'Fruits',
    carbs: 22.8,
    protein: 1.1,
    fat: 0.3,
    servingGrams: 120,
    servingName: '1 medium banana',
    keywords: 'kesel ambul kolikuttu',
  },
  {
    id: 'std:apple',
    name: 'Apple',
    category: 'Fruits',
    carbs: 13.8,
    protein: 0.3,
    fat: 0.2,
    servingGrams: 150,
    servingName: '1 medium apple',
    keywords: 'fruit',
  },
  {
    id: 'std:papaya',
    name: 'Papaya',
    category: 'Fruits',
    carbs: 10.8,
    protein: 0.5,
    fat: 0.3,
    servingGrams: 150,
    servingName: '1 bowl',
    keywords: 'papol',
  },
  {
    id: 'std:mango',
    name: 'Mango',
    category: 'Fruits',
    carbs: 15.0,
    protein: 0.8,
    fat: 0.4,
    servingGrams: 150,
    servingName: '1 medium',
    keywords: 'amba',
  },
  {
    id: 'std:watermelon',
    name: 'Watermelon',
    category: 'Fruits',
    carbs: 7.6,
    protein: 0.6,
    fat: 0.2,
    servingGrams: 200,
    servingName: '2 wedges',
    keywords: 'komadu',
  },
  {
    id: 'std:dates',
    name: 'Dates (Medjool / Dried)',
    category: 'Fruits',
    carbs: 75.0,
    protein: 2.0,
    fat: 0.2,
    servingGrams: 40,
    servingName: '2–3 dates',
    keywords: 'rata indi preworkout',
  },
  {
    id: 'std:orange',
    name: 'Orange / Mandarin',
    category: 'Fruits',
    carbs: 11.8,
    protein: 0.9,
    fat: 0.1,
    servingGrams: 130,
    servingName: '1 medium',
    keywords: 'dodam citrus',
  },

  // Vegetables
  {
    id: 'std:mixed-vegetables',
    name: 'Mixed Vegetables (Steamed / Stir-fry)',
    category: 'Vegetables',
    carbs: 11.0,
    protein: 2.8,
    fat: 1.5,
    servingGrams: 150,
    servingName: '1 cup',
    keywords: 'veggies chop suey',
  },
  {
    id: 'std:broccoli',
    name: 'Broccoli (Steamed)',
    category: 'Vegetables',
    carbs: 7.2,
    protein: 2.4,
    fat: 0.4,
    servingGrams: 100,
    servingName: '1 cup',
    keywords: 'greens',
  },
  {
    id: 'std:carrot-beans',
    name: 'Carrot & Green Beans',
    category: 'Vegetables',
    carbs: 8.5,
    protein: 1.5,
    fat: 0.3,
    servingGrams: 120,
    servingName: '1 cup',
    keywords: 'bonchi carrot',
  },
  {
    id: 'std:leafy-greens',
    name: 'Spinach / Gotukola / Greens',
    category: 'Vegetables',
    carbs: 3.6,
    protein: 2.9,
    fat: 0.4,
    servingGrams: 80,
    servingName: '1 serving',
    keywords: 'mallung salad kankung mukunuwenna',
  },
  {
    id: 'std:cucumber-salad',
    name: 'Cucumber & Tomato Salad',
    category: 'Vegetables',
    carbs: 3.8,
    protein: 0.8,
    fat: 0.2,
    servingGrams: 120,
    servingName: '1 bowl',
    keywords: 'pipinya thakkali',
  },
]

interface UsdaFood {
  fdcId: number
  description: string
  foodNutrients?: { nutrientId: number; unitName: string; value: number }[]
  servingSizeUnit?: string
  servingSize?: number
  householdServingFullText?: string
}

const usdaCategories: Record<string, string[]> = {
  Carbohydrates: ['Cereal Grains and Pasta', 'Baked Products', 'Breakfast Cereals'],
  Protein: [
    'Legumes and Legume Products',
    'Finfish and Shellfish Products',
    'Poultry Products',
    'Beef Products',
    'Dairy and Egg Products',
  ],
  Fats: ['Fats and Oils', 'Nut and Seed Products'],
  Fruits: ['Fruits and Fruit Juices'],
  Vegetables: ['Vegetables and Vegetable Products'],
}

interface FoodSearchResult {
  source: string
  id: string
  name: string
  carbs: number | null
  protein: number | null
  fat: number | null
  servingGrams: number | null | undefined
  servingName: string | null | undefined
  image?: string | null
}

interface UsdaFoodPortion {
  gramWeight?: number
  amount?: number
  modifier?: string
  measureUnit?: { name?: string }
}

interface UsdaFoodDetailResponse {
  foodPortions?: UsdaFoodPortion[]
}

function formatCatalogItem(item: CatalogFood): FoodSearchResult {
  return {
    source: `${item.category} · ${item.servingName} (${item.servingGrams} g)`,
    id: item.id,
    name: item.name,
    carbs: item.carbs,
    protein: item.protein,
    fat: item.fat,
    servingGrams: item.servingGrams,
    servingName: item.servingName,
  }
}

function searchCatalog(query: string, category: string): FoodSearchResult[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean)

  return COMMON_FOODS.filter((item) => {
    if (category && tokens.length === 0 && item.category !== category) {
      return false
    }
    if (category && tokens.length > 0 && item.category !== category) {
      // Allow direct text matches across categories if user typed a specific food name
      const haystack = `${item.name} ${item.keywords ?? ''}`.toLowerCase()
      return tokens.every((t) => haystack.includes(t))
    }
    if (tokens.length === 0) {
      return true
    }
    const haystack = `${item.name} ${item.category} ${item.keywords ?? ''}`.toLowerCase()
    return tokens.every((t) => haystack.includes(t))
  }).map(formatCatalogItem)
}

async function searchUsda(
  query: string,
  category: string,
  key: string,
): Promise<FoodSearchResult[]> {
  const { data } = await axios.post<{ foods: UsdaFood[] }>(
    'https://api.nal.usda.gov/fdc/v1/foods/search',
    {
      query: query || category,
      dataType: ['Foundation', 'SR Legacy', 'Survey (FNDDS)'],
      pageSize: 12,
      ...(!query && Object.prototype.hasOwnProperty.call(usdaCategories, category)
        ? { foodCategory: usdaCategories[category] }
        : {}),
    },
    { headers: { 'X-Api-Key': key }, timeout: 6000 },
  )
  return (data.foods ?? [])
    .filter((food) => /^[A-Za-z0-9 ,()\-/'%.&]+$/.test(food.description))
    .map((food) => {
      const grams = (id: number): number | null => {
        const value = food.foodNutrients?.find(
          (n) => n.nutrientId === id && n.unitName.toLowerCase() === 'g',
        )?.value
        return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
      }
      return {
        source: 'USDA FoodData Central',
        id: 'fdc:' + food.fdcId,
        name: food.description,
        carbs: grams(1005),
        protein: grams(1003),
        fat: grams(1004),
        servingGrams: food.servingSizeUnit?.toLowerCase() === 'g' ? food.servingSize : 100,
        servingName: food.householdServingFullText ?? '100 g',
      }
    })
}

interface PackagedFood {
  code: string
  product_name?: string
  product_name_en?: string
  image_front_small_url?: string
  serving_size?: string
  serving_quantity?: number
  serving_quantity_unit?: string
  nutriments?: Record<string, number>
}

async function searchPackaged(query: string, category: string): Promise<FoodSearchResult[]> {
  const tags: Record<string, string> = {
    Carbohydrates: 'cereals-and-their-products',
    Protein: 'legumes-and-their-products',
    Fats: 'fats',
    Fruits: 'fruits',
    Vegetables: 'vegetables',
  }
  const { data } = await axios.get<{ products: PackagedFood[] }>(
    'https://us.openfoodfacts.org/cgi/search.pl',
    {
      params: {
        search_terms: query,
        search_simple: 1,
        action: 'process',
        json: 1,
        lc: 'en',
        page_size: 10,
        fields:
          'code,product_name_en,product_name,image_front_small_url,serving_size,serving_quantity,serving_quantity_unit,nutriments',
        ...(!query && tags[category]
          ? { tagtype_0: 'categories', tag_contains_0: 'contains', tag_0: tags[category] }
          : {}),
      },
      headers: { 'User-Agent': 'Fullsterkur/1.0 (athlete food diary)' },
      timeout: 5500,
    },
  )
  return (data.products ?? [])
    .filter((p) => {
      const label = (p.product_name_en || p.product_name || '').trim()
      return Boolean(p.code && label && /^[A-Za-z0-9 ,()\-/'%.&]+$/.test(label))
    })
    .map((p) => {
      const label = (p.product_name_en || p.product_name || '').trim()
      const massServing =
        p.serving_quantity_unit === 'g' &&
        typeof p.serving_quantity === 'number' &&
        p.serving_quantity > 0
      const nutrient = (key: string): number | null => {
        const n = p.nutriments?.[key + '_100g']
        return typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100 ? n : null
      }
      return {
        id: 'off:' + p.code,
        name: label,
        source: 'Open Food Facts',
        carbs: nutrient('carbohydrates'),
        protein: nutrient('proteins'),
        fat: nutrient('fat'),
        servingGrams: massServing ? p.serving_quantity : null,
        servingName: massServing ? p.serving_size : null,
        image: p.image_front_small_url?.startsWith('https://images.openfoodfacts.org/')
          ? p.image_front_small_url
          : null,
      }
    })
}

export const searchFoods = async (req: Request, res: Response): Promise<Response> => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const category = typeof req.query.category === 'string' ? req.query.category : ''
  if (query.length > 120) {
    return createResponse(res, 400, 'Search query is too long.')
  }

  const localMatches = searchCatalog(query, category)
  if (!query) {
    return createResponse(res, 200, { foods: localMatches.slice(0, 25) })
  }

  const key = process.env.FDC_API_KEY || 'DEMO_KEY'
  const providers = await Promise.allSettled([
    searchUsda(query, category, key),
    searchPackaged(query, category),
  ])
  const supplied = providers.flatMap<FoodSearchResult>((r) =>
    r.status === 'fulfilled' ? r.value : [],
  )
  const seen = new Set(localMatches.map((item) => item.name.toLowerCase()))
  const merged = [
    ...localMatches,
    ...supplied.filter((item) => {
      const name = item.name.toLowerCase()
      if (!name || seen.has(name)) {
        return false
      }
      seen.add(name)
      return true
    }),
  ]
  return createResponse(res, 200, { foods: merged.slice(0, 25) })
}

export const foodPortions = async (req: Request, res: Response): Promise<Response> => {
  const id = String(req.params.id)
  if (!/^fdc:\d+$/.test(id)) {
    return createResponse(res, 400, 'Unsupported food identifier')
  }
  const key = process.env.FDC_API_KEY
  if (!key) {
    return createResponse(res, 503, 'Serving data unavailable')
  }
  try {
    const { data } = await axios.get<UsdaFoodDetailResponse>(
      'https://api.nal.usda.gov/fdc/v1/food/' + id.slice(4),
      {
        headers: { 'X-Api-Key': key },
        timeout: 6000,
      },
    )
    const portions = (data.foodPortions ?? [])
      .filter(
        (p): p is UsdaFoodPortion & { gramWeight: number; amount: number } =>
          typeof p.gramWeight === 'number' &&
          p.gramWeight > 0 &&
          typeof p.amount === 'number' &&
          p.amount > 0,
      )
      .map((p) => ({
        grams: p.gramWeight,
        name: p.amount + ' ' + (p.modifier || p.measureUnit?.name || 'serving'),
      }))
    return createResponse(res, 200, { portions })
  } catch {
    return createResponse(res, 503, 'Serving data unavailable')
  }
}
