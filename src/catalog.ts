import { useEffect, useState } from 'react'
import { makeFoodSearch } from './food-search'
import { foodSources, foods as starterFoods, type Food, type FoodSource, type NutrientAmount } from './nutrition'

export type Catalog = {
  foods: readonly Food[]
  byId: ReadonlyMap<string, Food>
  search(query: string): readonly Food[]
}

type CatalogState = {
  status: 'loading' | 'ready' | 'error'
  catalog: Catalog
}

type CatalogRow = [
  id: number, source: FoodSource, title: string,
  kcal: NutrientAmount, protein: NutrientAmount, carbs: NutrientAmount, fat: NutrientAmount, fiber: NutrientAmount,
]

function createCatalog(foods: readonly Food[]): Catalog {
  return { foods, byId: new Map(foods.map(food => [food.id, food])), search: makeFoodSearch(foods) }
}

const starter = createCatalog(starterFoods)
const initialState: CatalogState = { status: 'loading', catalog: starter }

function isCatalogRow(row: unknown): row is CatalogRow {
  return Array.isArray(row) && row.length === 8 &&
    Number.isSafeInteger(row[0]) && row[0] > 0 &&
    typeof row[1] === 'string' && Object.hasOwn(foodSources, row[1]) &&
    typeof row[2] === 'string' && row[2].trim().length > 0 &&
    row.slice(3).every(amount => amount === null || (Number.isFinite(amount) && amount >= 0))
}

function decodeCatalog(value: unknown): Catalog {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1 ||
    !('foods' in value) || !Array.isArray(value.foods) || !value.foods.length) {
    throw new Error('Dữ liệu kho USDA không đúng định dạng')
  }
  const localized = new Map(starterFoods.map(food => [food.fdcId, food]))
  const official = new Map<number, Food>()
  for (const row of value.foods) {
    if (!isCatalogRow(row)) throw new Error('Hồ sơ USDA không đúng định dạng')
    const [fdcId, source, title, kcal, protein, carbs, fat, fiber] = row
    if (official.has(fdcId)) throw new Error('Mã hồ sơ USDA trùng nhau')
    const alias = localized.get(fdcId)
    official.set(fdcId, {
      id: alias?.id ?? 'usda-' + fdcId,
      name: title,
      vi: alias?.vi ?? title,
      basis: alias?.basis ?? 'USDA · ' + foodSources[source],
      fdcId, source, nutrients: { kcal, protein, carbs, fat, fiber },
    })
  }
  const prioritized = starterFoods.map(food => official.get(food.fdcId) ?? food)
  return createCatalog([...prioritized, ...[...official.values()].filter(food => !localized.has(food.fdcId))])
}

let catalogRequest: Promise<Catalog> | undefined

function loadCatalog() {
  catalogRequest ??= fetch(import.meta.env.BASE_URL + 'usda-catalog.json', { signal: AbortSignal.timeout(15000) })
    .then(response => {
      if (!response.ok) throw new Error('Tải kho USDA thất bại')
      return response.json()
    })
    .then(decodeCatalog)
    .catch((error: unknown) => {
      catalogRequest = undefined
      throw error
    })
  return catalogRequest
}

export function useCatalog() {
  const [state, setState] = useState(initialState)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let current = true
    void loadCatalog().then(
      catalog => { if (current) setState({ status: 'ready', catalog }) },
      () => { if (current) setState({ status: 'error', catalog: starter }) },
    )
    return () => { current = false }
  }, [attempt])
  return { ...state, retry: () => { setState(initialState); setAttempt(value => value + 1) } }
}
