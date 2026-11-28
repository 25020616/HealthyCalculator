import { normalize } from './model'
import type { Food } from './nutrition'

// Each row pairs equivalent Vietnamese phrases with USDA search clauses.
// Spaces keep an English phrase together; + requires both terms in an official name.
const vietnameseAliases: ReadonlyArray<readonly [string, ...string[]]> = [
  ['phở', 'pho'],
  ['phở bò', 'pho+beef'],
  ['phở gà', 'pho+chicken'],
  ['bánh phở|sợi phở', 'rice noodle', 'flat rice noodle'],
  ['bánh mì|bánh mỳ', 'banh mi', 'vietnamese sandwich'],
  ['bánh mì trắng|bánh mỳ trắng', 'bread+white'],
  ['bánh mì que|bánh mì baguette', 'baguette'],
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
  ['gỏi cuốn', 'goi cuon', 'vietnamese spring roll', 'fresh spring roll'],
  ['chả giò|nem rán', 'cha gio', 'fried+spring roll', 'vietnamese egg roll'],
  ['bánh xèo', 'banh xeo', 'vietnamese pancake', 'vietnamese crepe'],
  ['bánh cuốn', 'banh cuon', 'vietnamese+steamed rice roll'],
  ['bánh chưng', 'banh chung'],
  ['bánh tét', 'banh tet'],
  ['bánh bao', 'baozi', 'steamed bun', 'bao bun'],
  ['bò kho', 'bo kho', 'vietnamese beef stew'],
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
  ['xôi', 'sticky rice+cooked', 'glutinous rice+cooked'],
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
  ['sấy khô|phơi khô|khô', 'dried', 'dehydrated'],
  ['muối chua|ngâm chua', 'pickled'],
  ['không thêm muối|không muối', 'without salt', 'no salt added', 'unsalted'],
]

const wordAliases: Readonly<Record<string, string>> = {
  berries: 'berry', blueberries: 'blueberry', strawberries: 'strawberry', raspberries: 'raspberry',
  cranberries: 'cranberry', cherries: 'cherry', potatoes: 'potato', tomatoes: 'tomato',
  anchovies: 'anchovy', peaches: 'peach', lychees: 'lychee', lentils: 'lentil',
  peas: 'pea', leaves: 'leaf', fries: 'fry', fish: 'fish', vegetables: 'vegetable',
}

function tokens(text: string): string[] {
  return (normalize(text).match(/[a-z0-9]+/g) ?? []).map(word => {
    if (Object.hasOwn(wordAliases, word)) return wordAliases[word]
    return word.length > 3 && word.endsWith('s') && !/(?:as|is|us|ss)$/.test(word) ? word.slice(0, -1) : word
  })
}

type Aliases = readonly string[]
type SearchEntry = { food: Food; english: string; display: string; curated: boolean }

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
    const displayedWords = tokens(food.vi)
    const english = ' ' + officialWords.join(' ') + ' '
    const display = ' ' + displayedWords.join(' ') + ' '
    const index = entries.push({ food, english, display, curated: display !== english }) - 1
    if (display !== english || !byFdcId.has(String(food.fdcId))) byFdcId.set(String(food.fdcId), food)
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

  return (query: string) => {
    const words = tokens(query)
    if (!words.length) return foods
    if (words.length === 1 && /^\d+$/.test(words[0])) {
      const food = byFdcId.get(words[0])
      return food ? [food] : []
    }
    const needle = words.join(' ')
    const { groups, includesAliases } = resolveAliases(words)
    // Bún contains a diacritic in Vietnamese. Exclude the English bread term on this spelling.
    const vietnameseBun = words[0] === 'bun' && /^bún(?:\s|$)/iu.test(query.trim().normalize('NFC'))
    const isSpecificDish = /^(?:pho|bun bo hue|bun thit nuong|bun rieu|com tam|goi cuon|cha gio|nem ran|hu tieu|banh mi|banh my|banh xeo|banh cuon|banh chung|banh tet)(?: |$)/.test(needle)
    const scores = new Map<number, number>()
    const setScore = (index: number, score: number) => {
      const former = scores.get(index)
      if (former === undefined || score < former) scores.set(index, score)
    }
    const supplemental = / (?:babyfood|infant|flavored|imitation|condiment) /
    const baseScore = (index: number) => {
      const { english, curated } = entries[index]
      return (curated ? 0 : 12) + (supplemental.test(english) && !supplemental.test(' ' + needle + ' ') ? 10 : 0)
    }

    for (const index of intersection(words.map(posting))) {
      const { english, display, curated } = entries[index]
      if (vietnameseBun && !curated) continue
      // If a dish name is entered, require its phrase instead of independent matches.
      if (isSpecificDish && !phraseIn(english, needle) && !phraseIn(display, needle)) continue
      const score = english === ' ' + needle + ' ' || display === ' ' + needle + ' ' ? -16
        : display.startsWith(' ' + needle + ' ') || english.startsWith(' ' + needle + ' ') ? -9
        : phraseIn(display, needle) || phraseIn(english, needle) ? -5 : 0
      setScore(index, baseScore(index) + score)
    }

    if (includesAliases) {
      const possible = groups.map(alternatives => {
        if (alternatives.length === 1) return clauseMatches(alternatives[0])
        const combined = new Set(alternatives.flatMap(clauseMatches))
        return [...combined].sort((a, b) => a - b)
      })
      for (const index of intersection(possible)) {
        // Prefer plain ingredients, while retaining records for combinations that contain them.
        const { english } = entries[index]
        const composite = / (?:with|sandwich|soup|salad|sauce|juice|cereal) /.test(english)
        const queryIsCombination = / (?:with|sandwich|soup|salad|sauce|juice|cereal) /.test(' ' + needle + ' ')
        setScore(index, baseScore(index) + 4 + (composite && !queryIsCombination && !isSpecificDish ? 9 : 0))
      }
    } else {
      const prefix = words.at(-1)!
      if (prefix.length >= 3) {
        const related = keywords.filter(word => word !== prefix && word.startsWith(prefix))
        const prefixMatches = [...new Set(related.flatMap(posting))].sort((a, b) => a - b)
        for (const index of intersection([...words.slice(0, -1).map(posting), prefixMatches])) {
          setScore(index, baseScore(index) + 30)
        }
      }
    }

    return [...scores].sort(([a, aScore], [b, bScore]) => aScore - bScore || a - b).map(([index]) => entries[index].food)
  }
}
