import { format } from './model'

export const nutrientKeys = ['kcal', 'protein', 'carbs', 'fat', 'fiber'] as const
export type NutrientAmount = number | null
export type Nutrients = {
  [Key in (typeof nutrientKeys)[number]]: NutrientAmount
}

export const foodSources = {
  sr: 'SR Legacy',
  survey: 'FNDDS',
  foundation: 'Foundation Foods',
}
export type FoodSource = keyof typeof foodSources

export type Food = {
  id: string
  name: string
  vi: string
  basis: string
  nutrients: Nutrients
  fdcId: number
  source?: FoodSource
}

type Ingredient = { foodId: string; grams: number }

const emptyNutrients: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
const unknownNutrients: Nutrients = { kcal: null, protein: null, carbs: null, fat: null, fiber: null }
export const formatNutrient = (amount: NutrientAmount | undefined) => amount == null ? '—' : format(amount)

// Fields from food_nutrient.csv: energy (1008), protein (1003),
// carbohydrate by difference (1005), total lipid (1004), dietary fiber (1079).
function entry(
  id: string, name: string, vi: string, basis: string, fdcId: number,
  kcal: number, protein: number, carbs: number, fat: number, fiber: number,
): Food {
  return { id, name, vi, basis, fdcId, source: 'sr', nutrients: { kcal, protein, carbs, fat, fiber } }
}

export const foods: Food[] = [
  entry('chicken-breast-roasted', 'Roasted chicken breast', 'Ức gà nướng', 'Thịt ức, bỏ da, đã nướng', 171477, 165, 31.02, 0, 3.57, 0),
  entry('chicken-breast-raw', 'Raw chicken breast', 'Ức gà sống', 'Bỏ da và xương, cân trước khi nấu', 171077, 120, 22.5, 0, 2.62, 0),
  entry('white-rice', 'Cooked white rice', 'Cơm trắng', 'Gạo hạt dài, đã nấu, không thêm muối', 169757, 130, 2.69, 28.17, 0.28, 0.4),
  entry('rice-noodles', 'Cooked rice noodles', 'Bún gạo đã nấu', 'Sợi bún gạo đã nấu, không tính nước dùng', 168914, 108, 1.79, 24.01, 0.2, 1),
  entry('potato-sweet', 'Boiled sweet potato', 'Khoai lang luộc', 'Đã luộc, bỏ vỏ', 168484, 76, 1.37, 17.72, 0.14, 2.5),
  entry('egg-hard-boiled', 'Hard-boiled whole egg', 'Trứng gà luộc', 'Lòng trắng và lòng đỏ, bỏ vỏ', 173424, 155, 12.58, 1.12, 10.61, 0),
  entry('firm-tofu', 'Firm tofu', 'Đậu phụ cứng', 'Chưa chế biến, làm đông bằng canxi sulfat', 172475, 144, 17.27, 2.78, 8.72, 2.3),
  entry('mung-beans', 'Boiled mung beans', 'Đậu xanh luộc', 'Hạt trưởng thành, đã luộc, không thêm muối', 174257, 105, 7.02, 19.15, 0.38, 7.6),
  entry('pork-tenderloin', 'Roasted pork tenderloin', 'Thăn heo nướng', 'Chỉ phần nạc, đã nướng', 168250, 143, 26.17, 0, 3.51, 0),
  entry('tilapia', 'Cooked tilapia', 'Cá rô phi nấu chín', 'Nấu bằng nhiệt khô', 175177, 128, 26.15, 0, 2.65, 0),
  entry('salmon', 'Cooked Atlantic salmon', 'Cá hồi Đại Tây Dương nấu chín', 'Cá nuôi, nấu bằng nhiệt khô', 175168, 206, 22.1, 0, 12.35, 0),
  entry('shrimp', 'Cooked shrimp', 'Tôm nấu chín', 'Hỗn hợp loài, nấu bằng nhiệt ẩm, có thể có chất giữ ẩm', 171971, 119, 22.78, 1.52, 1.7, 0),
  entry('bok-choy', 'Boiled bok choy', 'Cải thìa luộc', 'Đã luộc, để ráo, không thêm muối', 170391, 12, 1.56, 1.78, 0.16, 1),
  entry('broccoli', 'Boiled broccoli', 'Bông cải xanh luộc', 'Đã luộc, để ráo, không thêm muối', 169967, 35, 2.38, 7.18, 0.41, 3.3),
  entry('carrot', 'Raw carrot', 'Cà rốt', 'Sống', 170393, 41, 0.93, 9.58, 0.24, 2.8),
  entry('tomato', 'Raw tomato', 'Cà chua', 'Cà chua đỏ chín, sống, trung bình quanh năm', 170457, 18, 0.88, 3.89, 0.2, 1.2),
  entry('banana', 'Raw banana', 'Chuối', 'Sống, phần ăn được', 173944, 89, 1.09, 22.84, 0.33, 2.6),
  entry('apple', 'Raw apple with skin', 'Táo', 'Sống, ăn cả vỏ', 171688, 52, 0.26, 13.81, 0.17, 2.4),
  entry('milk-whole', 'Whole milk', 'Sữa nguyên kem', '3,25% chất béo, không bổ sung vitamin A và D', 172217, 61, 3.15, 4.78, 3.27, 0),
  entry('yogurt-plain', 'Plain whole-milk yogurt', 'Sữa chua nguyên kem', 'Sữa chua nguyên kem, loại nguyên vị', 171284, 61, 3.47, 4.66, 3.25, 0),
  entry('peanuts', 'Dry-roasted peanuts', 'Đậu phộng rang', 'Rang khô, không thêm muối', 173806, 587, 24.35, 21.26, 49.66, 8.4),
  entry('canola-oil', 'Canola oil', 'Dầu cải', 'Dầu hạt cải', 172336, 884, 0, 0, 100, 0),
  entry('sugar', 'Granulated sugar', 'Đường cát', 'Dùng theo lượng thực tế trong công thức', 169655, 387, 0, 99.98, 0, 0),
  entry('fish-sauce', 'Fish sauce', 'Nước mắm', 'Loại dùng trực tiếp, giá trị tham chiếu', 174531, 35, 5.06, 3.64, 0.01, 0),
  entry('soy-sauce', 'Soy sauce', 'Nước tương', 'Làm từ đậu nành và lúa mì', 174277, 53, 8.14, 4.93, 0.57, 0.8),
]

export function fdcFoodUrl(fdcId: number) {
  return `https://fdc.nal.usda.gov/portal-data/external/${fdcId}`
}

export const sources = [
  {
    name: 'USDA FoodData Central · Kho thực phẩm',
    url: 'https://fdc.nal.usda.gov/download-datasets/',
    description: 'HealthyCalculator dùng các bộ SR Legacy, Foundation Foods và FNDDS. Mỗi dòng có liên kết đến hồ sơ USDA tương ứng.',
  },
  {
    name: 'USDA FoodData Central · Tài liệu dữ liệu',
    url: 'https://fdc.nal.usda.gov/data-documentation/',
    description: 'Mô tả phương pháp và phạm vi từng bộ, từ dữ liệu phân tích thực phẩm đến món ăn ghi nhận trong khảo sát tại Mỹ.',
  },
  {
    name: 'American Journal of Clinical Nutrition · USDA FoodData Central',
    url: 'https://pubmed.ncbi.nlm.nih.gov/34893796/',
    description: 'Bài báo giới thiệu hệ thống dữ liệu và cách USDA tổng hợp các nguồn thành phần thực phẩm.',
  },
  {
    name: 'FAO/INFOODS · Tính thành phần món ăn từ công thức',
    url: 'https://www.fao.org/4/y4705e/y4705e23.htm',
    description: 'Tổng hợp thành phần nguyên liệu và chia theo khối lượng món sau chế biến. Ước tính ở đây điều chỉnh khối lượng, chưa hiệu chỉnh hao hụt chất dinh dưỡng theo cách nấu.',
  },
]

/** Scale per-100 g data to the specified edible weight. */
export function scaleNutrients(nutrients: Nutrients, grams: number): Nutrients {
  if (!Number.isFinite(grams) || grams < 0) return { ...unknownNutrients }
  return multiplyNutrients(nutrients, grams / 100)
}

function multiplyNutrients(nutrients: Nutrients, factor: number): Nutrients {
  const scaled = { ...unknownNutrients }
  for (const key of nutrientKeys) {
    const value = nutrients[key]
    const amount = value === null ? NaN : value * factor
    if (Number.isFinite(amount)) scaled[key] = amount
  }
  return scaled
}

export function sumNutrients(items: readonly Nutrients[]): Nutrients {
  return items.reduce((total, row) => {
    for (const key of nutrientKeys) {
      const addend = row[key]
      const value = total[key]
      total[key] = value !== null && addend !== null ? value + addend : null
    }
    return total
  }, { ...emptyNutrients })
}

/** Estimate a recipe by dividing the nutrient sum by its measured finished weight. */
const starterById = new Map(foods.map(food => [food.id, food]))

export function recipePer100g(
  ingredients: readonly Ingredient[],
  yieldGrams: number,
  foodList: ReadonlyMap<string, Food> = starterById,
): Nutrients | null {
  if (!Number.isFinite(yieldGrams) || yieldGrams <= 0 || !ingredients.length) return null
  const portions: Nutrients[] = []
  for (const { foodId, grams } of ingredients) {
    const food = foodList.get(foodId)
    if (!food || !Number.isFinite(grams) || grams <= 0) return null
    portions.push(scaleNutrients(food.nutrients, grams))
  }
  return multiplyNutrients(sumNutrients(portions), 100 / yieldGrams)
}
