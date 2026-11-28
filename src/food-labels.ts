import type { Catalog } from './catalog'
import { vietnameseFoodName } from './food-names-vi'
import { normalize } from './model'
import { foods, type Food } from './nutrition'
import type { Locale, Translations, Translate } from './i18n'

const names: Record<string, readonly [japanese: string, korean: string]> = {
  'chicken-breast-roasted': ['鶏むね肉（ロースト）', '구운 닭가슴살'],
  'chicken-breast-raw': ['鶏むね肉（生）', '생 닭가슴살'],
  'white-rice': ['白ごはん', '흰쌀밥'],
  'rice-noodles': ['米粉麺（調理済み）', '익힌 쌀국수 면'],
  'potato-sweet': ['ゆでサツマイモ', '삶은 고구마'],
  'egg-hard-boiled': ['固ゆで卵', '완숙 달걀'],
  'firm-tofu': ['硬めの豆腐', '단단한 두부'],
  'mung-beans': ['ゆで緑豆', '삶은 녹두'],
  'pork-tenderloin': ['豚ヒレ肉（ロースト）', '구운 돼지 안심'],
  tilapia: ['ティラピア（加熱済み）', '익힌 틸라피아'],
  salmon: ['タイセイヨウサケ（加熱済み）', '익힌 대서양 연어'],
  shrimp: ['エビ（加熱済み）', '익힌 새우'],
  'bok-choy': ['ゆでチンゲンサイ', '삶은 청경채'],
  broccoli: ['ゆでブロッコリー', '삶은 브로콜리'],
  carrot: ['ニンジン（生）', '생 당근'],
  tomato: ['トマト（生）', '생 토마토'],
  banana: ['バナナ（生）', '생 바나나'],
  apple: ['皮付きリンゴ（生）', '껍질째 먹는 생사과'],
  'milk-whole': ['全乳', '전지우유'],
  'yogurt-plain': ['全乳プレーンヨーグルト', '전지우유 플레인 요거트'],
  peanuts: ['素煎りピーナッツ', '건식 볶은 땅콩'],
  'canola-oil': ['キャノーラ油', '카놀라유'],
  sugar: ['グラニュー糖', '과립 설탕'],
  'fish-sauce': ['魚醤（ヌクマム）', '피시 소스(느억맘)'],
  'soy-sauce': ['しょうゆ', '간장'],
}

export const basisTranslations: Translations = {
  'Thịt ức, bỏ da, đã nướng': ['Roasted breast meat, skin removed', '皮を除いた鶏むね肉、ロースト', '껍질을 제거하고 구운 가슴살'],
  'Bỏ da và xương, cân trước khi nấu': ['Skinless and boneless, weighed before cooking', '皮と骨を除き、加熱前に計量', '껍질과 뼈를 제거하고 조리 전 계량'],
  'Gạo hạt dài, đã nấu, không thêm muối': ['Cooked long-grain rice, no added salt', '長粒米、炊飯済み、塩無添加', '소금을 넣지 않고 지은 장립종 쌀'],
  'Sợi bún gạo đã nấu, không tính nước dùng': ['Cooked rice noodles, without broth', '調理済みの米粉麺、スープを除く', '국물을 제외한 익힌 쌀국수 면'],
  'Đã luộc, bỏ vỏ': ['Boiled, peeled', 'ゆでたもの、皮なし', '삶아서 껍질을 제거함'],
  'Lòng trắng và lòng đỏ, bỏ vỏ': ['White and yolk, without shell', '白身と黄身、殻を除く', '껍데기를 제거한 흰자와 노른자'],
  'Chưa chế biến, làm đông bằng canxi sulfat': ['Uncooked, set with calcium sulfate', '加熱前、硫酸カルシウムで凝固', '조리 전, 황산칼슘으로 응고'],
  'Hạt trưởng thành, đã luộc, không thêm muối': ['Mature beans, boiled without added salt', '成熟豆、塩を加えずにゆでたもの', '소금을 넣지 않고 삶은 성숙한 콩'],
  'Chỉ phần nạc, đã nướng': ['Lean meat only, roasted', '赤身のみ、ロースト', '살코기만 사용, 구운 것'],
  'Nấu bằng nhiệt khô': ['Cooked with dry heat', '乾熱調理', '건열 조리'],
  'Cá nuôi, nấu bằng nhiệt khô': ['Farmed, cooked with dry heat', '養殖、乾熱調理', '양식, 건열 조리'],
  'Hỗn hợp loài, nấu bằng nhiệt ẩm, có thể có chất giữ ẩm': ['Mixed species, cooked with moist heat, may include moisture-retaining additives', '複数の種、湿熱調理。保水剤を含む場合があります', '여러 종, 습열 조리. 보수제가 포함될 수 있음'],
  'Đã luộc, để ráo, không thêm muối': ['Boiled and drained, no added salt', '塩を加えずにゆで、水気を切ったもの', '소금 없이 삶아 물기를 뺀 것'],
  Sống: ['Raw', '生', '생것'],
  'Cà chua đỏ chín, sống, trung bình quanh năm': ['Ripe red tomato, raw, year-round average', '赤く熟したトマト、生、通年平均', '잘 익은 빨간 생토마토, 연간 평균'],
  'Sống, phần ăn được': ['Raw, edible portion', '生、可食部', '생것, 먹을 수 있는 부분'],
  'Sống, ăn cả vỏ': ['Raw, with skin', '生、皮付き', '껍질째 먹는 생것'],
  '3,25% chất béo, không bổ sung vitamin A và D': ['3.25% milk fat, no added vitamins A or D', '乳脂肪分3.25%、ビタミンA・D無添加', '유지방 3.25%, 비타민 A·D 무첨가'],
  'Sữa chua nguyên kem, loại nguyên vị': ['Plain whole-milk yogurt', '全乳プレーンヨーグルト', '전지우유 플레인 요거트'],
  'Rang khô, không thêm muối': ['Dry roasted, no added salt', '乾煎り、塩無添加', '건식 볶음, 소금 무첨가'],
  'Dầu hạt cải': ['Rapeseed oil', '菜種油', '유채씨유'],
  'Dùng theo lượng thực tế trong công thức': ['Use the measured amount in the recipe', 'レシピで実際に使う量で計算', '레시피에 실제로 사용한 양을 입력'],
  'Loại dùng trực tiếp, giá trị tham chiếu': ['Ready to use, reference values', 'そのまま使用するタイプ、参照値', '바로 사용하는 제품의 참고값'],
  'Làm từ đậu nành và lúa mì': ['Made from soybeans and wheat', '大豆と小麦を使用', '대두와 밀로 제조'],
}

const starterNames = new Map(foods.map(food => [food.id, food.name]))
const vietnameseNames = new WeakMap<Food, ReturnType<typeof vietnameseFoodName>>()

function vietnameseLabel(food: Food) {
  let localized = vietnameseNames.get(food)
  if (!localized) {
    localized = food.vi !== food.name ? { name: food.vi, partial: false } : vietnameseFoodName(food.fdcId, food.name)
    vietnameseNames.set(food, localized)
  }
  return localized
}

export function foodName(food: Food, locale: Locale): string {
  if (locale === 'vi') return vietnameseLabel(food).name
  const translated = names[food.id]
  if (locale === 'ja' && translated) return translated[0]
  if (locale === 'ko' && translated) return translated[1]
  return starterNames.get(food.id) ?? food.name
}

export function foodBasis(food: Food, t: Translate, locale?: Locale): string {
  const basis = t(food.basis)
  if (locale !== 'vi') return basis

  const label = vietnameseLabel(food)
  if (label.name === food.name) return basis + ' · Tên gốc tiếng Anh'
  return [basis, label.partial && 'Bản dịch một phần', 'Tên gốc USDA: ' + food.name].filter(Boolean).join(' · ')
}

export function searchFoods(catalog: Catalog, query: string, locale: Locale): readonly Food[] {
  const matches = catalog.search(query)
  if (locale === 'vi' || locale === 'en') return matches
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  if (!terms.length) return matches

  const localizedMatches: Food[] = []
  for (const id of starterNames.keys()) {
    const food = catalog.byId.get(id)
    if (!food) continue
    const label = normalize(foodName(food, locale))
    if (terms.every(term => label.includes(term))) localizedMatches.push(food)
  }
  if (!localizedMatches.length) return matches
  const localizedIds = new Set(localizedMatches.map(food => food.id))
  return [...localizedMatches, ...matches.filter(food => !localizedIds.has(food.id))]
}
