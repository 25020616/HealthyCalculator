export interface Ingredient {
  foodId: string
  grams: number
}

export interface Recipe {
  id: string
  name: string
  yieldGrams: number
  ingredients: Ingredient[]
}

const recipeKey = 'healthy-calculator.recipes.v1'
const positiveNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0

export function isRecipe(value: unknown): value is Recipe {
  if (typeof value !== 'object' || value === null) return false
  const recipe = value as Partial<Recipe>
  return typeof recipe.id === 'string' &&
    typeof recipe.name === 'string' && Boolean(recipe.name.trim()) &&
    positiveNumber(recipe.yieldGrams) &&
    Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0 &&
    recipe.ingredients.every(ingredient => ingredient && typeof ingredient.foodId === 'string' && positiveNumber(ingredient.grams))
}

export function loadRecipes(): Recipe[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(recipeKey) ?? '[]')
    return Array.isArray(value) ? value.filter(isRecipe) : []
  } catch {
    return []
  }
}

export function storeRecipes(recipes: Recipe[]) {
  try {
    localStorage.setItem(recipeKey, JSON.stringify(recipes))
    return true
  } catch {
    return false
  }
}

export const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })
export const format = (value: number) => numberFormat.format(value)

export const normalize = (text: string) => text
  .toLowerCase()
  .normalize('NFD')
  .replace(/\p{Diacritic}/gu, '')
  .replaceAll('đ', 'd')
