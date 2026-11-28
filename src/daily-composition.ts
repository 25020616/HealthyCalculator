import type { Catalog } from './catalog'
import { foodName } from './food-labels'
import type { JournalEntry } from './journal-model'
import { normalize, type Recipe } from './model'
import { recipePer100g, scaleNutrients, type Nutrients } from './nutrition'

const dailyKeys = ['protein', 'carbs', 'fat', 'fiber'] as const
type DailyNutrients = Pick<Nutrients, (typeof dailyKeys)[number]>

export function summarizeDay(entries: readonly JournalEntry[], date: string, resolveLegacy: (entry: JournalEntry) => Nutrients | null) {
  const amounts: DailyNutrients = { protein: 0, carbs: 0, fat: 0, fiber: 0 }
  let count = 0
  let missingEntries = 0
  for (const entry of entries) {
    if (entry.date !== date) continue
    count += 1
    const snapshot = entry.nutrients ?? resolveLegacy(entry)
    if (!snapshot) missingEntries += 1
    for (const key of dailyKeys) {
      const current = amounts[key]
      const next = snapshot?.[key]
      const total = current === null || next == null ? NaN : current + next
      amounts[key] = Number.isFinite(total) ? total : null
    }
  }
  return {
    count,
    missingEntries,
    incomplete: count > 0 && dailyKeys.some(key => amounts[key] === null),
    nutrients: count > 0 ? amounts : null,
  }
}

const labelKey = (label: string) => normalize(label).trim().replace(/\s+/g, ' ')
type Match = { type: 'food' | 'recipe'; id: string }
const sampleLabels = ['Chicken floss · sample', '鶏むね肉でんぶ・サンプル', '닭가슴살 플로스 · 예시']

export function makeLegacyResolver(catalog: Catalog, recipes: readonly Recipe[], sample?: Recipe) {
  const index = new Map<string, Match | null>()
  const recipeIndex = new Map(recipes.map(recipe => [recipe.id, recipe]))
  function indexLabel(name: string, match: Match) {
    const label = labelKey(name)
    const found = index.get(label)
    if (found === undefined) index.set(label, match)
    else if (found && (found.id !== match.id || found.type !== match.type)) index.set(label, null)
  }
  for (const food of catalog.foods) {
    const match = { type: 'food', id: food.id } as const
    indexLabel(food.name, match)
    if (food.name !== food.vi) {
      for (const locale of ['vi', 'en', 'ja', 'ko'] as const) indexLabel(foodName(food, locale), match)
    }
  }
  for (const recipe of recipes) indexLabel(recipe.name, { type: 'recipe', id: recipe.id })
  if (sample) {
    recipeIndex.set('sample:' + sample.id, sample)
    for (const name of [sample.name, ...sampleLabels]) indexLabel(name, { type: 'recipe', id: 'sample:' + sample.id })
  }

  return (entry: JournalEntry): Nutrients | null => {
    const match = index.get(labelKey(entry.label))
    if (!match) return null
    const recipe = match.type === 'recipe' ? recipeIndex.get(match.id) : undefined
    const per100 = recipe
      ? recipePer100g(recipe.ingredients, recipe.yieldGrams, catalog.byId)
      : catalog.byId.get(match.id)?.nutrients
    return per100 ? scaleNutrients(per100, entry.grams) : null
  }
}
