import { foodName } from './food-labels'
import { normalize } from './model'
import type { Food } from './nutrition'

// Each row pairs equivalent Vietnamese phrases with USDA search clauses.
// Spaces keep an English phrase together; + requires both terms in an official name.
const vietnameseAliases: ReadonlyArray<readonly [string, ...string[]]> = [
  ['phở', 'pho'],
  ['phở bò', 'pho+beef'],
  ['phở gà', 'pho+chicken'],
  ['bánh phở|sợi phở', 'rice noodle', 'flat rice noodle'],
  ['bánh mì|bánh mỳ', 'banh mi', 'vietnamese sandwich', 'bread+french'],
  ['bánh mì thịt|bánh mỳ thịt', 'banh mi+meat', 'vietnamese sandwich+meat'],
  ['bánh mì trắng|bánh mỳ trắng', 'bread+white'],
  ['bánh mì que|bánh mì baguette', 'baguette', 'bread+french'],
  ['bún', 'rice vermicelli', 'rice noodle'],
  ['bún gạo|bún tươi', 'rice vermicelli', 'rice noodle'],
  ['bún bò huế', 'bun bo hue', 'hue+beef+rice noodle'],
  ['bún thịt nướng', 'bun thit nuong', 'vietnamese+grilled pork+rice noodle'],
  ['bún riêu|bún riêu cua', 'bun rieu', 'vietnamese+crab+rice noodle+soup'],
  ['miến|miến dong|bún tàu', 'cellophane noodle', 'glass noodle', 'mung bean noodle'],
  ['hủ tiếu|hủ tíu', 'hu tieu'],
  ['hủ tiếu khô', 'hu tieu kho', 'hu tieu+dry'],
  ['sợi hủ tiếu khô', 'dried+rice noodle'],
  ['cơm tấm', 'com tam', 'vietnamese broken rice'],
  ['gạo tấm', 'broken rice'],
  ['gỏi cuốn', 'goi cuon', 'vietnamese spring roll', 'fresh spring roll', 'roll+vegetable+rice paper+not fried'],
  ['chả giò|nem rán', 'cha gio', 'fried+spring roll', 'vietnamese egg roll', 'egg roll'],
  ['bánh tráng', 'rice paper'],
  ['bánh xèo', 'banh xeo', 'vietnamese pancake', 'vietnamese crepe'],
  ['bánh cuốn', 'banh cuon', 'vietnamese+steamed rice roll'],
  ['bánh chưng', 'banh chung'],
  ['bánh tét', 'banh tet'],
  ['bánh bao', 'baozi', 'steamed bun', 'bao bun'],
  ['bò kho', 'bo kho', 'vietnamese beef stew'],
  ['canh gà|súp gà', 'chicken+soup'],
  ['canh rau|súp rau củ', 'vegetable+soup'],
  ['cháo gà', 'congee+chicken', 'rice porridge+chicken'],
  ['cơm gà', 'rice bowl+chicken', 'rice+chicken'],
  ['cơm chiên trứng|cơm rang trứng', 'fried rice+egg', 'rice+fried+egg'],
  ['cà phê sữa đá', 'vietnamese iced coffee', 'iced coffee+condensed milk'],
  ['trà sữa', 'milk tea', 'bubble tea'],
  ['ruốc gà|ruốc ức gà|chà bông gà', 'chicken floss'],
  ['chà bông heo|ruốc heo|ruốc lợn', 'pork floss'],
  ['ức gà|lườn gà', 'chicken+breast'],
  ['đùi gà', 'chicken+thigh', 'chicken+drumstick'],
  ['cánh gà', 'chicken+wing'],
  ['thịt gà|gà', 'chicken'],
  ['gà tây', 'turkey'],
  ['thịt vịt|vịt', 'duck'],
  ['thịt bò|bò', 'beef'],
  ['thịt bò xay|bò xay', 'ground beef', 'beef+ground'],
  ['thăn bò|thăn nội bò', 'beef+tenderloin'],
  ['bắp bò', 'beef+shank'],
  ['thịt lợn|thịt heo|lợn|heo', 'pork'],
  ['thịt lợn xay|thịt heo xay|heo xay', 'ground pork', 'pork+ground'],
  ['thăn heo|thăn lợn', 'pork+tenderloin', 'pork+loin'],
  ['ba chỉ|ba rọi', 'pork belly', 'pork+belly'],
  ['sườn heo|sườn lợn', 'pork+rib'],
  ['xúc xích', 'sausage', 'frankfurter'],
  ['cá hồi', 'salmon'],
  ['cá thu', 'mackerel'],
  ['cá ngừ', 'tuna'],
  ['cá rô phi', 'tilapia'],
  ['cá basa|cá ba sa', 'basa', 'pangasius', 'swai'],
  ['cá mòi', 'sardine'],
  ['cá cơm', 'anchovy'],
  ['cá trích', 'herring'],
  ['cá tuyết', 'cod'],
  ['cá', 'fish'],
  ['tôm', 'shrimp', 'prawn'],
  ['cua', 'crab'],
  ['mực', 'squid', 'calamari'],
  ['bạch tuộc', 'octopus'],
  ['nghêu|ngao', 'clam'],
  ['hàu|hào', 'oyster'],
  ['sò điệp', 'scallop'],
  ['trứng gà|trứng', 'egg'],
  ['quả trứng|quả trứng gà', 'egg'],
  ['trứng luộc|trứng gà luộc|trứng gà luộc chín', 'egg+hard boiled', 'egg+whole+boiled'],
  ['trứng gà sống|trứng sống', 'egg+whole+raw'],
  ['trứng ốp la|trứng chiên|trứng rán', 'egg+whole+fried', 'egg+fried'],
  ['trứng tráng|trứng chiên đánh', 'egg+omelet', 'egg+omelette'],
  ['trứng bác|trứng khuấy', 'scrambled egg'],
  ['trứng vịt', 'duck+egg'],
  ['trứng cút', 'quail+egg'],
  ['lòng trắng trứng', 'egg white'],
  ['lòng đỏ trứng', 'egg yolk'],
  ['cơm', 'rice+cooked', 'rice+steamed'],
  ['cơm trắng', 'rice+white+cooked', 'rice+white+steamed'],
  ['cơm gạo lứt|cơm lứt', 'rice+brown+cooked', 'rice+brown+steamed'],
  ['cơm chiên|cơm rang', 'fried rice', 'rice+fried'],
  ['cháo|cháo gạo', 'congee', 'rice porridge'],
  ['gạo lứt', 'rice+brown+raw', 'rice+brown+uncooked'],
  ['gạo trắng', 'rice+white+raw', 'rice+white+uncooked'],
  ['gạo nếp', 'glutinous rice', 'sticky rice', 'rice+glutinous'],
  ['xôi', 'sticky rice+cooked', 'glutinous rice+cooked', 'rice+glutinous+cooked'],
  ['yến mạch', 'oat', 'oatmeal'],
  ['ngô|bắp', 'corn'],
  ['mì trứng', 'egg noodle'],
  ['mì ăn liền|mì gói|mì tôm', 'instant noodle', 'instant ramen', 'ramen'],
  ['mì ý|mì spaghetti', 'spaghetti'],
  ['nui', 'macaroni', 'pasta'],
  ['khoai lang', 'sweet potato'],
  ['khoai tây', 'potato'],
  ['khoai môn', 'taro'],
  ['khoai mì|sắn', 'cassava', 'yuca'],
  ['bột mì', 'wheat flour', 'flour+wheat'],
  ['bột gạo', 'rice flour', 'flour+rice'],
  ['bột nếp', 'glutinous rice flour', 'rice flour+glutinous'],
  ['bột năng', 'tapioca starch', 'cassava starch', 'tapioca flour'],
  ['rau muống', 'water spinach', 'swamp morning glory', 'ipomoea aquatica', 'kangkong', 'ong choy'],
  ['rau ngót', 'sweet leaf', 'sauropus androgynus'],
  ['rau dền', 'amaranth leaf', 'amaranth green'],
  ['rau cải bó xôi|cải bó xôi|rau chân vịt', 'spinach'],
  ['bông cải xanh|súp lơ xanh', 'broccoli'],
  ['bông cải trắng|súp lơ trắng', 'cauliflower'],
  ['cải thìa|cải chíp', 'bok choy', 'pak choi', 'pak choy'],
  ['cải thảo', 'napa cabbage', 'chinese cabbage+pe tsai'],
  ['bắp cải', 'cabbage'],
  ['xà lách|rau diếp', 'lettuce'],
  ['dưa leo|dưa chuột', 'cucumber'],
  ['cà chua', 'tomato'],
  ['cà rốt', 'carrot'],
  ['cà tím', 'eggplant', 'aubergine'],
  ['bí đỏ|bí ngô', 'pumpkin'],
  ['bí xanh|bí đao', 'wax gourd', 'winter melon', 'ash gourd'],
  ['khổ qua|mướp đắng', 'bitter melon', 'bitter gourd', 'balsam pear'],
  ['đậu bắp', 'okra'],
  ['đậu que|đậu cô ve|đậu cove', 'green bean', 'snap bean'],
  ['đậu Hà Lan', 'pea', 'garden pea'],
  ['giá đỗ|giá đậu xanh', 'mung bean sprout', 'bean+mung+sprout', 'bean+mung+sprouted'],
  ['nấm hương|nấm đông cô', 'shiitake'],
  ['nấm rơm', 'straw mushroom', 'volvariella'],
  ['nấm kim châm', 'enoki'],
  ['nấm mỡ', 'button mushroom', 'mushroom+white'],
  ['nấm mèo|mộc nhĩ', 'wood ear', 'cloud ear', 'auricularia'],
  ['hành tây', 'onion'],
  ['hành lá', 'scallion', 'green onion', 'spring onion'],
  ['hành tím', 'shallot'],
  ['tỏi', 'garlic'],
  ['gừng', 'ginger'],
  ['nghệ', 'turmeric'],
  ['sả', 'lemongrass', 'lemon grass'],
  ['rau mùi|ngò rí', 'cilantro', 'coriander leaf'],
  ['húng quế', 'basil'],
  ['tía tô', 'perilla', 'shiso'],
  ['hạt tiêu', 'black pepper', 'pepper+black'],
  ['ớt chuông', 'bell pepper', 'sweet pepper'],
  ['ớt', 'chili pepper', 'chile pepper', 'hot pepper'],
  ['trái cây|hoa quả', 'fruit', 'banana', 'apple', 'pear', 'orange', 'mango', 'papaya', 'pineapple', 'grape'],
  ['chuối', 'banana'],
  ['táo', 'apple'],
  ['lê', 'pear'],
  ['cam', 'orange'],
  ['quýt', 'tangerine', 'mandarin orange', 'clementine'],
  ['bưởi', 'pomelo', 'pummelo'],
  ['bưởi chùm', 'grapefruit'],
  ['chanh xanh', 'lime'],
  ['chanh vàng', 'lemon'],
  ['xoài', 'mango'],
  ['đu đủ', 'papaya'],
  ['dứa|thơm|khóm', 'pineapple'],
  ['dưa hấu', 'watermelon'],
  ['dưa lưới', 'cantaloupe', 'muskmelon'],
  ['nho', 'grape'],
  ['ổi', 'guava'],
  ['thanh long', 'dragon fruit', 'dragonfruit', 'pitaya'],
  ['quả bơ|trái bơ', 'avocado'],
  ['dâu tây', 'strawberry'],
  ['việt quất', 'blueberry'],
  ['chôm chôm', 'rambutan'],
  ['vải thiều|quả vải', 'lychee', 'litchi'],
  ['nhãn', 'longan'],
  ['măng cụt', 'mangosteen'],
  ['sầu riêng', 'durian'],
  ['mít', 'jackfruit'],
  ['dừa', 'coconut'],
  ['nước dừa', 'coconut water'],
  ['nước cốt dừa', 'coconut milk', 'coconut cream'],
  ['đậu phụ|đậu hũ|tàu hũ', 'tofu', 'bean curd'],
  ['đậu phụ cứng|đậu hũ cứng', 'tofu+firm'],
  ['đậu phụ non|đậu hũ non', 'tofu+silken', 'tofu+soft'],
  ['đậu nành|đỗ tương', 'soybean', 'soy bean'],
  ['đậu xanh|đỗ xanh', 'mung bean', 'bean+mung'],
  ['đậu đỏ|đỗ đỏ', 'adzuki bean', 'bean+adzuki', 'red bean', 'bean+kidney+red'],
  ['đậu đen|đỗ đen', 'black bean', 'bean+black'],
  ['đậu gà', 'chickpea', 'garbanzo'],
  ['đậu lăng', 'lentil'],
  ['đậu phộng|lạc', 'peanut'],
  ['hạt điều', 'cashew'],
  ['hạnh nhân', 'almond'],
  ['óc chó', 'walnut'],
  ['mè|vừng', 'sesame'],
  ['hạt chia', 'chia seed'],
  ['sữa tươi|sữa bò|sữa', 'milk'],
  ['sữa nguyên kem', 'whole milk', 'milk+whole'],
  ['sữa tách béo', 'skim milk', 'milk+nonfat', 'milk+skim'],
  ['sữa đặc', 'condensed milk', 'milk+condensed'],
  ['sữa đậu nành', 'soy milk', 'soymilk'],
  ['sữa chua', 'yogurt', 'yoghurt'],
  ['phô mai|phô mát', 'cheese'],
  ['bơ đậu phộng|bơ lạc', 'peanut butter'],
  ['bơ lạt', 'butter+unsalted'],
  ['bơ mặn', 'butter+salted'],
  ['nước mắm', 'fish sauce', 'nuoc mam'],
  ['nước tương|xì dầu', 'soy sauce', 'shoyu'],
  ['dầu hào', 'oyster sauce'],
  ['dầu mè|dầu vừng', 'sesame oil', 'oil+sesame'],
  ['dầu ô liu', 'olive oil', 'oil+olive'],
  ['dầu dừa', 'coconut oil', 'oil+coconut'],
  ['dầu cải', 'canola oil', 'oil+canola', 'oil+rapeseed'],
  ['đường cát|đường trắng', 'granulated sugar', 'sugar+granulated'],
  ['đường nâu', 'brown sugar', 'sugar+brown'],
  ['mật ong', 'honey'],
  ['muối', 'salt'],
  ['sống', 'raw', 'uncooked'],
  ['tươi', 'raw', 'fresh'],
  ['nấu chín|đã nấu|đã nấu chín|chín', 'cooked', 'boiled', 'steamed', 'roasted', 'baked', 'grilled', 'fried', 'braised', 'broiled'],
  ['luộc', 'boiled'],
  ['hấp', 'steamed'],
  ['nướng', 'roasted', 'grilled', 'baked', 'broiled'],
  ['chiên|rán', 'fried'],
  ['xào', 'stir fried', 'sauteed'],
  ['hầm', 'stewed', 'braised'],
  ['áp chảo', 'pan fried', 'pan seared'],
  ['bỏ da|không da', 'skinless', 'meat only'],
  ['không xương|bỏ xương', 'boneless'],
  ['đông lạnh', 'frozen'],
  ['đóng hộp', 'canned'],
  ['sấy khô|phơi khô|khô', 'dried', 'dehydrated', 'dry'],
  ['muối chua|ngâm chua', 'pickled'],
  ['không thêm muối|không muối', 'without salt', 'no salt added', 'unsalted'],
]

const wordAliases: Readonly<Record<string, string>> = {
  berries: 'berry', blueberries: 'blueberry', strawberries: 'strawberry', raspberries: 'raspberry',
  cranberries: 'cranberry', cherries: 'cherry', potatoes: 'potato', tomatoes: 'tomato',
  anchovies: 'anchovy', peaches: 'peach', lychees: 'lychee', lentils: 'lentil',
  peas: 'pea', leaves: 'leaf', fries: 'fry', fish: 'fish', vegetables: 'vegetable',
}

const preparationPatterns: ReadonlyArray<readonly [RegExp, RegExp]> = [
  [/\b(?:song|raw|uncooked)\b/, /\b(?:song|raw|uncooked)\b/],
  [/\b(?:luoc|boiled)\b/, /\b(?:luoc|boiled)\b/],
  [/\b(?:hap|steamed)\b/, /\b(?:hap|steamed)\b/],
  [/\bnuong\b/, /\b(?:nuong|roasted|grilled|baked|broiled)\b/],
  [/\b(?:chien|ran|fried)\b/, /\b(?:chien|ran|fried)\b/],
  [/\bxao\b/, /\b(?:xao|stir fried|sauteed)\b/],
  [/\b(?:ham|braised|stewed)\b/, /\b(?:ham|stewed|braised)\b/],
  [/\bap chao\b/, /\b(?:ap chao|pan fried|pan seared)\b/],
  [/\b(?:dong lanh|frozen)\b/, /\b(?:dong lanh|frozen)\b/],
  [/\b(?:dong hop|canned)\b/, /\b(?:dong hop|canned)\b/],
  [/\b(?:say kho|phoi kho|dry|dried|dehydrated)\b/, /\b(?:say kho|phoi kho|dry|dried|dehydrated)\b/],
  [/\b(?:nau chin|da nau|chin|cooked)\b/, /\b(?:nau chin|da nau|chin|cooked|boiled|steamed|roasted|grilled|baked|fried|braised|broiled|sauteed|stewed)\b/],
  [/\b(?:roasted|grilled|baked|broiled|poached|smoked)\b/, /\b(?:roasted|grilled|baked|broiled|poached|smoked)\b/],
]
const supplements = /\b(?:babyfood|baby food|infant|formula)\b/
const composites = /\b(?:with|sandwich|soup|salad|sauce|juice|cereal|breaded|breading|flavored|imitation|condiment|nugget)\b/

function cleanQuery(query: string) {
  return normalize(query).trim()
    .replace(/^(?:(?:lam on\s+|please\s+)?(?:cho (?:toi|minh|em|tao|t)(?:\s+(?:xem|tim|biet))?|(?:tim|tra cuu)\s+(?:giup|ho)(?:\s+(?:toi|minh|em|tao))?|tim|tra cuu|can i get|show me|find me|search for|look up)\b[\s,:]+)+/, '')
    .replace(/^(?:thanh phan dinh duong (?:cua|trong)|dinh duong (?:cua|trong)|tinh dinh duong (?:cua|cho)|thong tin ve|nutrition (?:in|for|of))\s+/, '')
    .replace(/^(?:mon an|mon)\s+/, '')
    .replace(/(?:^|[\s(])\d+(?:[.,]\d+)?\s*(?:kilograms?|grams?|k[gɡ]|mg|g|ml|lit|ounces?|oz|qua|trai|mieng|chen|bat|to|ly|coc|phan|servings?|pieces?|cups?)\b/g, ' ')
    .replace(/^\d+(?:[.,]\d+)?\s+(?=[a-z])/, '')
    .replace(/\b(?:giup (?:toi|minh|em)|voi a|please|cam on)\b[\s.!?]*$/, '')
    .trim()
}

function editDistance(left: string, right: string, limit: number) {
  if (Math.abs(left.length - right.length) > limit) return limit + 1
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index)
  let earlier = previous
  for (let row = 1; row <= left.length; row++) {
    const current = [row]
    let minimum = row
    for (let column = 1; column <= right.length; column++) {
      const same = left[row - 1] === right[column - 1]
      let distance = Math.min(current[column - 1] + 1, previous[column] + 1, previous[column - 1] + Number(!same))
      if (row > 1 && column > 1 && left[row - 1] === right[column - 2] && left[row - 2] === right[column - 1]) {
        distance = Math.min(distance, earlier[column - 2] + 1)
      }
      current[column] = distance
      minimum = Math.min(minimum, distance)
    }
    if (minimum > limit) return limit + 1
    earlier = previous
    previous = current
  }
  return previous[right.length]
}

function tokens(text: string): string[] {
  return (normalize(text).match(/[a-z0-9]+/g) ?? []).map(word => {
    if (Object.hasOwn(wordAliases, word)) return wordAliases[word]
    return word.length > 3 && word.endsWith('s') && !/(?:as|is|us|ss)$/.test(word) ? word.slice(0, -1) : word
  })
}

type Aliases = readonly string[]
type SearchEntry = { food: Food; english: string; display: string; originalDisplay: string; preparation: string; baseScore: number }

function phraseIn(haystack: string, phrase: string) {
  return haystack.includes(' ' + phrase + ' ')
}

export function makeFoodSearch(foods: readonly Food[]): (query: string) => readonly Food[] {
  const phrases = new Map<string, Aliases>()
  let maxPhraseSize = 1
  for (const [names, ...alternatives] of vietnameseAliases) {
    for (const alias of names.split('|')) {
      const words = tokens(alias)
      phrases.set(words.join(' '), alternatives)
      maxPhraseSize = Math.max(maxPhraseSize, words.length)
    }
  }

  const entries: SearchEntry[] = []
  const postings = new Map<string, number[]>()
  const byFdcId = new Map<string, Food>()
  for (const food of foods) {
    const officialWords = tokens(food.name)
    const displayName = foodName(food, 'vi')
    const displayedWords = tokens(displayName)
    const english = ' ' + officialWords.join(' ') + ' '
    const display = ' ' + displayedWords.join(' ') + ' '
    const originalDisplay = ' ' + (displayName.normalize('NFC').toLowerCase().match(/\p{L}+/gu) ?? []).join(' ') + ' '
    const preparation = (english + display).replace(/\b(?:not|non) (?:fried|cooked|grilled|baked|smoked)\b/g, '')
    const curated = food.vi !== food.name
    const complexity = Math.max(0, Math.min(9, officialWords.length - 5))
    const baseScore = (curated ? 0 : 12) + complexity + (/\b(?:flavored|imitation|condiment)\b/.test(english) ? 8 : 0)
    const index = entries.push({ food, english, display, originalDisplay, preparation, baseScore }) - 1
    if (curated || !byFdcId.has(String(food.fdcId))) byFdcId.set(String(food.fdcId), food)
    for (const word of new Set([...officialWords, ...displayedWords])) {
      const list = postings.get(word)
      if (list) list.push(index)
      else postings.set(word, [index])
    }
  }

  function posting(word: string): readonly number[] {
    return postings.get(word) ?? []
  }

  function intersection(lists: Array<readonly number[]>): number[] {
    if (lists.length === 0) return []
    if (lists.length === 1) return [...lists[0]]
    lists.sort((a, b) => a.length - b.length)
    let matches = [...lists[0]]
    for (const next of lists.slice(1)) {
      let present = 0
      matches = matches.filter(index => {
        while (present < next.length && next[present] < index) present++
        return next[present] === index
      })
      if (matches.length === 0) break
    }
    return matches
  }

  const clauses = new Map<string, readonly number[]>()
  const keywords = [...postings.keys()]
  const aliasWords = new Set([...phrases.keys()].flatMap(phrase => phrase.split(' ')))
  const wordIsKnown = (word: string) => postings.has(word) || aliasWords.has(word)
  const compact = new Map<string, string[]>()
  const vocabulary = new Map<number, string[]>()
  for (const word of new Set([...aliasWords, ...keywords])) {
    if (word.length < 3 || word.length > 30 || !/^[a-z]+$/.test(word)) continue
    const candidates = vocabulary.get(word.length)
    if (candidates) candidates.push(word)
    else vocabulary.set(word.length, [word])
  }
  for (const phrase of phrases.keys()) {
    const words = phrase.split(' ')
    if (words.length > 1) compact.set(words.join(''), words)
  }
  function clauseMatches(clause: string): readonly number[] {
    const cached = clauses.get(clause)
    if (cached) return cached
    const required = clause.split('+').map(part => tokens(part))
    const results = intersection(required.flat().map(posting)).filter(index => (
      required.every(phrase => phraseIn(entries[index].english, phrase.join(' ')))
    ))
    // Reuse common expansions but keep the cache bounded when free-text fragments are mixed in.
    if (clauses.size >= 256) clauses.clear()
    clauses.set(clause, results)
    return results
  }

  function resolveAliases(words: string[]): { groups: Aliases[]; includesAliases: boolean } {
    const groups: Aliases[] = []
    let includesAliases = false
    for (let offset = 0; offset < words.length;) {
      let length = Math.min(maxPhraseSize, words.length - offset)
      let alternatives: Aliases | undefined
      for (; length > 0; length--) {
        alternatives = phrases.get(words.slice(offset, offset + length).join(' '))
        if (alternatives) break
      }
      if (alternatives) {
        includesAliases = true
        groups.push(alternatives)
        offset += length
      } else {
        groups.push([words[offset++]])
      }
    }
    return { groups, includesAliases }
  }

  function rank(words: string[], accentedAliases: readonly string[], fuzzy: boolean) {
    const needle = words.join(' ')
    const { groups, includesAliases } = resolveAliases(words)
    const requirements = preparationPatterns.filter(([queryPattern]) => queryPattern.test(needle)).map(([, match]) => match)
    const isSpecificDish = /^(?:pho|bun bo hue|bun thit nuong|bun rieu|com tam|com ga|com chien|com rang|goi cuon|cha gio|nem ran|hu tieu|banh mi|banh my|banh xeo|banh cuon|banh chung|banh tet)(?: |$)/.test(needle)
    const isChickenEgg = /\btrung ga\b/.test(needle)
    const isChicken = /\bga\b/.test(needle) && !/\bga tay\b/.test(needle)
    const wantsSupplement = supplements.test(needle)
    const wantsComposite = composites.test(needle) || isSpecificDish
    const scores = new Map<number, number>()
    const setScore = (index: number, score: number) => {
      const { english, preparation } = entries[index]
      if (requirements.some(match => !match.test(preparation)) || supplements.test(english) && !wantsSupplement) return
      if (isChickenEgg && /\b(?:duck|quail|goose|turkey)\b/.test(english)) return
      if (isChicken && /\bturkey\b/.test(english) && !/\bchicken\b/.test(english)) return
      if (composites.test(english) && !wantsComposite) score += fuzzy ? 12 : 6
      const former = scores.get(index)
      if (former === undefined || score < former) scores.set(index, score)
    }
    for (const index of intersection(words.map(posting))) {
      const { english, display, originalDisplay } = entries[index]
      // An accented Vietnamese alias establishes the meaning of a folded word such as tôm or bún.
      if (accentedAliases.some(term => !phraseIn(originalDisplay, term))) continue
      // If a dish name is entered, require its phrase instead of independent matches.
      if (isSpecificDish && !phraseIn(english, needle) && !phraseIn(display, needle)) continue
      const score = english === ' ' + needle + ' ' || display === ' ' + needle + ' ' ? -16
        : display.startsWith(' ' + needle + ' ') || english.startsWith(' ' + needle + ' ') ? -9
        : phraseIn(display, needle) || phraseIn(english, needle) ? -5 : 0
      setScore(index, entries[index].baseScore + score)
    }

    if (includesAliases) {
      const possible = groups.map(alternatives => {
        if (alternatives.length === 1) return clauseMatches(alternatives[0])
        const combined = new Set(alternatives.flatMap(clauseMatches))
        return [...combined].sort((a, b) => a - b)
      })
      for (const index of intersection(possible)) {
        setScore(index, entries[index].baseScore + 4)
      }
    } else if (!fuzzy) {
      const prefix = words.at(-1)!
      if (prefix.length >= 3) {
        const related = keywords.filter(word => word !== prefix && word.startsWith(prefix))
        const prefixMatches = [...new Set(related.flatMap(posting))].sort((a, b) => a - b)
        for (const index of intersection([...words.slice(0, -1).map(posting), prefixMatches])) {
          setScore(index, entries[index].baseScore + 30)
        }
      }
    }

    return [...scores].sort(([a, aScore], [b, bScore]) => aScore - bScore || a - b)
  }

  function correctSpaces(words: string[]) {
    const expanded = words.flatMap(word => !wordIsKnown(word) ? compact.get(word) ?? [word] : [word])
    const variants = [expanded]
    for (let index = 1; index < expanded.length; index++) {
      const left = expanded[index - 1]
      const right = expanded[index]
      const joined = left + right
      if (!wordIsKnown(left) || !wordIsKnown(right)) {
        const recognized = compact.get(joined) ?? (wordIsKnown(joined) ? [joined] : null)
        if (recognized) variants.push([...expanded.slice(0, index - 1), ...recognized, ...expanded.slice(index + 1)])
      }
    }
    for (const [index, word] of expanded.entries()) {
      if (wordIsKnown(word) || !/^[a-z]{7,30}$/.test(word)) continue
      for (let split = 3; split <= word.length - 3; split++) {
        const left = word.slice(0, split)
        const right = word.slice(split)
        const first = compact.get(left) ?? (wordIsKnown(left) ? [left] : null)
        const second = compact.get(right) ?? (wordIsKnown(right) ? [right] : null)
        if (first && second) variants.push([...expanded.slice(0, index), ...first, ...second, ...expanded.slice(index + 1)])
      }
    }
    return variants
  }

  function spellings(word: string) {
    if (wordIsKnown(word)) return [{ word, distance: 0 }]
    if (!/^[a-z]{3,30}$/.test(word)) return []
    const limit = word.length >= 8 ? 2 : 1
    const similar: { word: string; distance: number }[] = []
    for (let length = word.length - limit; length <= word.length + limit; length++) {
      for (const candidate of vocabulary.get(length) ?? []) {
        const distance = editDistance(word, candidate, limit)
        if (distance <= limit) similar.push({ word: candidate, distance })
      }
    }
    return similar.sort((a, b) => a.distance - b.distance || Number(aliasWords.has(b.word)) - Number(aliasWords.has(a.word)) ||
      (postings.get(b.word)?.length ?? 0) - (postings.get(a.word)?.length ?? 0)).slice(0, 5)
  }

  return (query: string) => {
    const identifier = /^(?:(?:fdc(?:\s*id)?|usda)\s*[:\s-]*)?#?([0-9]+)$/i.exec(query.trim())
    if (identifier) {
      const food = byFdcId.get(identifier[1])
      return food ? [food] : []
    }
    const words = tokens(cleanQuery(query))
    if (!words.length) return query.trim() ? [] : foods
    const accentedAliases = (query.normalize('NFC').toLowerCase().match(/\p{L}+/gu) ?? []).filter(term => {
      const word = tokens(term)[0]
      return term !== normalize(term) && aliasWords.has(word) && words.includes(word)
    })
    const exact = rank(words, accentedAliases, false)
    if (exact.length || words.length > 12) return exact.map(([index]) => entries[index].food)

    for (const variant of correctSpaces(words)) {
      if (variant.join(' ') === words.join(' ')) continue
      const matches = rank(variant, accentedAliases, false)
      if (matches.length) return matches.map(([index]) => entries[index].food)
    }

    // Keep already recognized terms intact, including explicit preparation words.
    // Only explore a bounded set of spellings when both exact and separator forms fail.
    let candidates: { words: string[]; distance: number }[] = [{ words: [], distance: 0 }]
    for (const word of words) {
      const variants = spellings(word)
      if (!variants.length) return []
      candidates = candidates.flatMap(candidate => variants.map(variant => ({
        words: [...candidate.words, variant.word], distance: candidate.distance + variant.distance,
      }))).filter(candidate => candidate.distance <= 3).sort((a, b) => a.distance - b.distance).slice(0, 12)
    }
    const best = new Map<number, number>()
    for (const candidate of candidates) {
      if (!candidate.distance) continue
      for (const [index, score] of rank(candidate.words, accentedAliases, true)) {
        const weighted = score + candidate.distance * 8
        best.set(index, Math.min(best.get(index) ?? Infinity, weighted))
      }
    }
    return [...best].sort(([a, aScore], [b, bScore]) => aScore - bScore || a - b).map(([index]) => entries[index].food)
  }
}
