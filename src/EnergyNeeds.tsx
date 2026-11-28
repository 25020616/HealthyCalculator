import { useId, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Activity, ArrowUpRight, RotateCcw } from 'lucide-react'
import {
  activityLevels,
  calculateEnergyNeeds,
  defaultEnergyProfile,
  loadEnergyProfile,
  storeEnergyProfile,
  type ActivityLevelId,
  type BiologicalSex,
  type EnergyProfile,
} from './energy-needs-model'
import { useI18n, type Locale } from './i18n'
import type { NutrientAmount } from './nutrition'
import { Button, Card, Count, ease, GlassSelect, NumberStepper, SegmentedPill } from './ui'
import './energy-needs.css'

const mifflinRefUrl = 'https://pubmed.ncbi.nlm.nih.gov/2305711/'
const whoYouthRefUrl = 'https://www.who.int/tools/your-life-your-health/life-phase/adolescence-and-youth-10-to-24-years/keeping-well-in-adolescence-and-youth'

const copyByLocale = {
  vi: {
    eyebrow: 'Nhu cầu năng lượng',
    title: 'Calories cần đủ mỗi ngày',
    description: 'Ước tính mức năng lượng duy trì (TDEE) và chuyển hóa cơ bản (BMR) theo cân nặng, chiều cao, tuổi, giới tính và mức vận động.',
    sex: 'Giới tính sinh học',
    male: 'Nam',
    female: 'Nữ',
    reset: 'Đặt lại',
    age: 'Tuổi',
    ageUnit: 'tuổi',
    height: 'Chiều cao',
    weight: 'Cân nặng',
    decrease: (field: string) => `Giảm ${field.toLowerCase()}`,
    increase: (field: string) => `Tăng ${field.toLowerCase()}`,
    activity: 'Mức vận động',
    activities: {
      sedentary: 'Ít vận động (ngồi nhiều, ít tập)',
      light: 'Vận động nhẹ (1–3 buổi/tuần)',
      moderate: 'Vận động vừa (3–5 buổi/tuần)',
      active: 'Vận động nhiều (6–7 buổi/tuần)',
      'very-active': 'Rất năng động (lao động nặng / tập 2 buổi/ngày)',
    },
    emptyTitle: 'Nhập thông số để xem ước tính',
    emptyDetail: 'Điền tuổi, chiều cao và cân nặng để tính lượng calories cần đủ mỗi ngày và đối chiếu với nhật ký.',
    incompleteTitle: 'Chưa đủ thông tin',
    incompleteDetail: 'Vui lòng điền đủ cả tuổi, chiều cao và cân nặng.',
    invalid: {
      age: 'Nhập tuổi hợp lệ từ 1 đến 120.',
      heightCm: 'Nhập chiều cao hợp lệ từ 50 đến 250 cm.',
      weightKg: 'Nhập cân nặng hợp lệ từ 15 đến 300 kg.',
    },
    under18Title: 'Công thức áp dụng cho người từ 18 tuổi trở lên',
    under18Detail: 'Ở độ tuổi dưới 18, cơ thể đang phát triển nên nhu cầu năng lượng thay đổi theo giai đoạn tăng trưởng. Hãy trao đổi với bác sĩ hoặc chuyên gia dinh dưỡng thay vì dùng công thức TDEE người lớn.',
    whoYouthLink: 'WHO · Sức khỏe tuổi vị thành niên',
    tdeeLabel: 'Calories cần đủ (duy trì)',
    kcalPerDay: 'kcal / ngày',
    bmrLabel: 'Chuyển hóa cơ bản (BMR)',
    compareHead: 'Đối chiếu ngày',
    compareNoData: 'Chưa có đủ dữ liệu kcal trong ngày này để đối chiếu.',
    compareUnder: (diff: string) => `Còn khoảng ${diff} kcal so với mức duy trì ước tính.`,
    compareExact: 'Khớp với mức duy trì ước tính.',
    compareOver: (diff: string) => `Cao hơn khoảng ${diff} kcal so với mức duy trì ước tính.`,
    macroRefTitle: 'Gợi ý phân bổ cân đối tham khảo (20% đạm · 50% carb · 30% béo)',
    protein: 'Đạm',
    carbs: 'Carbohydrate',
    fat: 'Chất béo',
    disclaimer: 'Ước tính theo công thức Mifflin-St Jeor (1990) cho người trưởng thành. Con số thực tế thay đổi tùy khối cơ và thói quen hằng ngày.',
    sourceLink: 'Mifflin-St Jeor (1990) · PubMed',
    storageWarn: 'Trình duyệt không lưu được thông số cá nhân vào bộ nhớ cục bộ.',
  },
  en: {
    eyebrow: 'Energy needs',
    title: 'Daily calorie requirement',
    description: 'Estimate your maintenance energy (TDEE) and basal metabolic rate (BMR) from weight, height, age, sex, and activity level.',
    sex: 'Biological sex',
    male: 'Male',
    female: 'Female',
    reset: 'Reset',
    age: 'Age',
    ageUnit: 'yrs',
    height: 'Height',
    weight: 'Weight',
    decrease: (field: string) => `Decrease ${field.toLowerCase()}`,
    increase: (field: string) => `Increase ${field.toLowerCase()}`,
    activity: 'Activity level',
    activities: {
      sedentary: 'Sedentary (desk work, little exercise)',
      light: 'Lightly active (1–3 days/week)',
      moderate: 'Moderately active (3–5 days/week)',
      active: 'Very active (6–7 days/week)',
      'very-active': 'Extra active (physical job / 2x daily training)',
    },
    emptyTitle: 'Enter your details to estimate',
    emptyDetail: 'Fill in age, height, and weight to estimate your daily maintenance calories and compare against your log.',
    incompleteTitle: 'Missing details',
    incompleteDetail: 'Please enter age, height, and weight.',
    invalid: {
      age: 'Enter an age between 1 and 120.',
      heightCm: 'Enter a height between 50 and 250 cm.',
      weightKg: 'Enter a weight between 15 and 300 kg.',
    },
    under18Title: 'Formula applies to adults 18 and older',
    under18Detail: 'Before age 18, energy requirements depend on growth and development stage. Consult a doctor or registered dietitian instead of using adult TDEE equations.',
    whoYouthLink: 'WHO · Adolescent health',
    tdeeLabel: 'Estimated daily calories',
    kcalPerDay: 'kcal / day',
    bmrLabel: 'Basal metabolic rate (BMR)',
    compareHead: 'Compared with',
    compareNoData: 'Not enough logged calorie data on this date to compare.',
    compareUnder: (diff: string) => `About ${diff} kcal below estimated maintenance.`,
    compareExact: 'Matches estimated maintenance.',
    compareOver: (diff: string) => `About ${diff} kcal above estimated maintenance.`,
    macroRefTitle: 'Balanced reference breakdown (20% protein · 50% carbs · 30% fat)',
    protein: 'Protein',
    carbs: 'Carbohydrate',
    fat: 'Fat',
    disclaimer: 'Estimated with the Mifflin-St Jeor (1990) equation for adults. Actual needs vary with muscle mass and daily routine.',
    sourceLink: 'Mifflin-St Jeor (1990) · PubMed',
    storageWarn: 'This browser could not save your profile locally.',
  },
  ja: {
    eyebrow: '必要エネルギー量',
    title: '1日に必要なカロリー目安',
    description: '体重・身長・年齢・性別・活動レベルから維持カロリー（TDEE）と基礎代謝量（BMR）を推定します。',
    sex: '生物学的性別',
    male: '男性',
    female: '女性',
    reset: 'リセット',
    age: '年齢',
    ageUnit: '歳',
    height: '身長',
    weight: '体重',
    decrease: (field: string) => `${field}を減らす`,
    increase: (field: string) => `${field}を増やす`,
    activity: '身体活動レベル',
    activities: {
      sedentary: '低い（デスクワーク中心・運動少なめ）',
      light: 'やや低い（週1〜3日の軽い運動）',
      moderate: '標準（週3〜5日の運動）',
      active: '高い（週6〜7日の運動）',
      'very-active': '非常に高い（肉体労働・1日2回の運動）',
    },
    emptyTitle: '数値を入力して目安を表示',
    emptyDetail: '年齢・身長・体重を入力すると、1日の必要カロリー目安と記録との比較が表示されます。',
    incompleteTitle: '入力が不足しています',
    incompleteDetail: '年齢・身長・体重をすべて入力してください。',
    invalid: {
      age: '年齢は1〜120の範囲で入力してください。',
      heightCm: '身長は50〜250 cmの範囲で入力してください。',
      weightKg: '体重は15〜300 kgの範囲で入力してください。',
    },
    under18Title: 'この計算式は18歳以上が対象です',
    under18Detail: '18歳未満の成長期は発達段階により必要量が異なります。成人のTDEE計算式ではなく医師や管理栄養士にご相談ください。',
    whoYouthLink: 'WHO · 思春期の健康',
    tdeeLabel: '1日の必要カロリー目安',
    kcalPerDay: 'kcal / 日',
    bmrLabel: '基礎代謝量 (BMR)',
    compareHead: '選択日の比較',
    compareNoData: 'この日は比較できるカロリー記録が不足しています。',
    compareUnder: (diff: string) => `維持目安より約 ${diff} kcal 少ない状態です。`,
    compareExact: '維持目安とほぼ同じです。',
    compareOver: (diff: string) => `維持目安より約 ${diff} kcal 多い状態です。`,
    macroRefTitle: 'バランス配分の参考値（たんぱく質20%・炭水化物50%・脂質30%）',
    protein: 'たんぱく質',
    carbs: '炭水化物',
    fat: '脂質',
    disclaimer: '成人向けの Mifflin-St Jeor 式（1990）による推定値です。筋肉量や日々の活動により個人差があります。',
    sourceLink: 'Mifflin-St Jeor (1990) · PubMed',
    storageWarn: 'ブラウザーにプロファイルを保存できませんでした。',
  },
  ko: {
    eyebrow: '필요 에너지',
    title: '하루 적정 칼로리',
    description: '체중, 신장, 나이, 성별, 활동량으로 하루 유지 칼로리(TDEE)와 기초대사량(BMR)을 추정합니다.',
    sex: '생물학적 성별',
    male: '남성',
    female: '여성',
    reset: '초기화',
    age: '나이',
    ageUnit: '세',
    height: '신장',
    weight: '체중',
    decrease: (field: string) => `${field} 줄이기`,
    increase: (field: string) => `${field} 늘리기`,
    activity: '활동 수준',
    activities: {
      sedentary: '적음 (좌식 위주, 운동 거의 안 함)',
      light: '가벼움 (주 1–3회 운동)',
      moderate: '보통 (주 3–5회 운동)',
      active: '많음 (주 6–7회 운동)',
      'very-active': '매우 많음 (육체노동 / 하루 2회 운동)',
    },
    emptyTitle: '정보를 입력해 추정치 보기',
    emptyDetail: '나이, 신장, 체중을 입력하면 하루 적정 칼로리와 기록 비교를 볼 수 있습니다.',
    incompleteTitle: '입력이 부족합니다',
    incompleteDetail: '나이, 신장, 체중을 모두 입력해 주세요.',
    invalid: {
      age: '나이는 1~120 사이로 입력하세요.',
      heightCm: '신장은 50~250 cm 사이로 입력하세요.',
      weightKg: '체중은 15~300 kg 사이로 입력하세요.',
    },
    under18Title: '이 공식은 만 18세 이상 성인 기준입니다',
    under18Detail: '만 18세 미만 성장기에는 성장 단계에 따라 필요 열량이 달라집니다. 성인 TDEE 공식 대신 의사나 영양 전문가와 상담하세요.',
    whoYouthLink: 'WHO · 청소년 건강',
    tdeeLabel: '하루 적정 칼로리 (유지)',
    kcalPerDay: 'kcal / 일',
    bmrLabel: '기초대사량 (BMR)',
    compareHead: '선택 날짜 비교',
    compareNoData: '이 날짜에는 비교할 칼로리 기록이 부족합니다.',
    compareUnder: (diff: string) => `유지 추정치보다 약 ${diff} kcal 적습니다.`,
    compareExact: '유지 추정치와 같습니다.',
    compareOver: (diff: string) => `유지 추정치보다 약 ${diff} kcal 많습니다.`,
    macroRefTitle: '균형 영양 비율 참고치 (단백질 20% · 탄수화물 50% · 지방 30%)',
    protein: '단백질',
    carbs: '탄수화물',
    fat: '지방',
    disclaimer: '성인 대상 Mifflin-St Jeor (1990) 공식을 사용한 추정치이며 근육량과 일상 활동에 따라 달라질 수 있습니다.',
    sourceLink: 'Mifflin-St Jeor (1990) · PubMed',
    storageWarn: '브라우저에 프로필을 저장하지 못했습니다.',
  },
} satisfies Record<Locale, Record<string, unknown>>

function sliderProgress(raw: string, min: number, max: number) {
  const num = Number(raw.trim())
  if (!raw.trim() || !Number.isFinite(num)) return { val: min, pct: 0 }
  const clamped = Math.min(max, Math.max(min, num))
  return { val: clamped, pct: ((clamped - min) / (max - min)) * 100 }
}

type EnergyNeedsProps = {
  loggedKcal?: NutrientAmount
  loggedIncomplete?: boolean
  dateLabel: string
}

export function EnergyNeeds({ loggedKcal, loggedIncomplete, dateLabel }: EnergyNeedsProps) {
  const { locale, formatNumber } = useI18n()
  const copy = copyByLocale[locale]
  const reduced = useReducedMotion()
  const baseId = useId()
  const [profile, setProfile] = useState<EnergyProfile>(loadEnergyProfile)
  const [storageFailed, setStorageFailed] = useState(false)

  function updateProfile(patch: Partial<EnergyProfile>) {
    const next = { ...profile, ...patch }
    setProfile(next)
    setStorageFailed(!storeEnergyProfile(next))
  }

  function resetProfile() {
    setProfile(defaultEnergyProfile)
    setStorageFailed(!storeEnergyProfile(defaultEnergyProfile))
  }

  const hasCustomValues =
    profile.sex !== defaultEnergyProfile.sex ||
    profile.age !== '' ||
    profile.heightCm !== '' ||
    profile.weightKg !== '' ||
    profile.activity !== defaultEnergyProfile.activity

  const result = calculateEnergyNeeds(profile)
  const canCompare = result.status === 'ready' && typeof loggedKcal === 'number' && Number.isFinite(loggedKcal) && !loggedIncomplete
  const pct = canCompare ? Math.min(100, Math.round((loggedKcal / result.tdee) * 100)) : 0
  const diff = canCompare ? Math.round(loggedKcal - result.tdee) : 0

  const ageSlider = sliderProgress(profile.age, 16, 80)
  const heightSlider = sliderProgress(profile.heightCm, 130, 220)
  const weightSlider = sliderProgress(profile.weightKg, 35, 160)

  const stateTransition = reduced
    ? { duration: 0 }
    : { duration: .22, ease }

  const metricFields = [
    {
      key: 'age' as const,
      label: copy.age,
      unit: copy.ageUnit,
      value: profile.age,
      min: 1,
      max: 120,
      step: 1,
      decimals: 0,
      placeholder: '20',
      inputMode: 'numeric' as const,
      sliderMin: 16,
      sliderMax: 80,
      sliderStep: 1,
      slider: ageSlider,
    },
    {
      key: 'heightCm' as const,
      label: copy.height,
      unit: 'cm',
      value: profile.heightCm,
      min: 50,
      max: 250,
      step: 1,
      decimals: 1,
      placeholder: '170',
      inputMode: 'decimal' as const,
      sliderMin: 130,
      sliderMax: 220,
      sliderStep: 1,
      slider: heightSlider,
    },
    {
      key: 'weightKg' as const,
      label: copy.weight,
      unit: 'kg',
      value: profile.weightKg,
      min: 15,
      max: 300,
      step: 0.5,
      decimals: 1,
      placeholder: '65',
      inputMode: 'decimal' as const,
      sliderMin: 35,
      sliderMax: 160,
      sliderStep: 0.5,
      slider: weightSlider,
    },
  ]

  const activityOptions = activityLevels.map(level => ({
    value: level.id,
    label: copy.activities[level.id],
    note: `×${level.factor}`,
  }))

  return <Card className="card-inner energy-card" id="energy-needs-panel">
    <div className="panel-head energy-head">
      <div>
        <p className="eyebrow">{copy.eyebrow}</p>
        <h2>{copy.title}</h2>
        <p>{copy.description}</p>
      </div>
      <span className="panel-icon"><Activity size={21} aria-hidden /></span>
    </div>

    {storageFailed && <p className="storage-warning" role="status">{copy.storageWarn}</p>}

    <div className="energy-grid">
      <div className="energy-form">
        <div className="energy-sex-row">
          <div>
            <span className="energy-field-label">{copy.sex}</span>
            <SegmentedPill
              ariaLabel={copy.sex}
              value={profile.sex}
              onChange={(sex: BiologicalSex) => updateProfile({ sex })}
              options={[
                { id: 'male', label: copy.male },
                { id: 'female', label: copy.female },
              ]}
            />
          </div>
          {hasCustomValues && (
            <Button variant="quiet" className="energy-reset" onClick={resetProfile}>
              <RotateCcw size={14} aria-hidden /> {copy.reset}
            </Button>
          )}
        </div>

        <div className="energy-metrics-inputs">
          {metricFields.map(field => {
            const inputId = `${baseId}-${field.key}`
            return <div className="energy-metric-field" key={field.key}>
              <label htmlFor={inputId}>{field.label}</label>
              <NumberStepper
                id={inputId}
                value={field.value}
                onChange={next => updateProfile({ [field.key]: next })}
                min={field.min}
                max={field.max}
                step={field.step}
                decimals={field.decimals}
                unit={field.unit}
                placeholder={field.placeholder}
                inputMode={field.inputMode}
                decreaseLabel={copy.decrease(field.label)}
                increaseLabel={copy.increase(field.label)}
              />
              <input
                type="range"
                className="energy-slider"
                aria-label={field.label}
                min={field.sliderMin}
                max={field.sliderMax}
                step={field.sliderStep}
                value={field.slider.val}
                style={{ '--slider-pct': `${field.slider.pct}%` } as React.CSSProperties}
                onChange={event => updateProfile({ [field.key]: event.target.value })}
              />
            </div>
          })}
        </div>

        <div className="energy-activity-field">
          <label htmlFor={baseId + '-activity'}>{copy.activity}</label>
          <GlassSelect
            id={baseId + '-activity'}
            ariaLabel={copy.activity}
            options={activityOptions}
            value={profile.activity}
            onChange={(activity: ActivityLevelId) => updateProfile({ activity })}
          />
        </div>
      </div>

      <div className="energy-result" aria-live="polite">
        <AnimatePresence mode="wait">
          {result.status === 'empty' && (
            <motion.div key="empty" className="energy-placeholder"
              initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, y: -6 }} transition={stateTransition}>
              <strong>{copy.emptyTitle}</strong>
              <span>{copy.emptyDetail}</span>
            </motion.div>
          )}
          {result.status === 'incomplete' && (
            <motion.div key="incomplete" className="energy-placeholder"
              initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, y: -6 }} transition={stateTransition}>
              <strong>{copy.incompleteTitle}</strong>
              <span>{copy.incompleteDetail}</span>
            </motion.div>
          )}
          {result.status === 'invalid' && (
            <motion.div key={'invalid-' + result.field} className="energy-placeholder"
              initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, y: -6 }} transition={stateTransition}>
              <strong>{copy.invalid[result.field]}</strong>
            </motion.div>
          )}
          {result.status === 'under-18' && (
            <motion.div key="under-18" className="energy-placeholder"
              initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, y: -6 }} transition={stateTransition}>
              <strong>{copy.under18Title}</strong>
              <span>{copy.under18Detail}</span>
              <a className="inline-link" href={whoYouthRefUrl} target="_blank" rel="noopener noreferrer">
                {copy.whoYouthLink} <ArrowUpRight size={14} aria-hidden />
              </a>
            </motion.div>
          )}
          {result.status === 'ready' && (
            <motion.div key="ready" className="energy-result-inner"
              initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, y: -6 }} transition={stateTransition}>
              <div className="energy-result-main">
                <div>
                  <span>{copy.tdeeLabel}</span>
                  <div className="energy-tdee">
                    <Count value={result.tdee} format={formatNumber} /> <small>{copy.kcalPerDay}</small>
                  </div>
                </div>
                <div className="energy-bmr">
                  <span>{copy.bmrLabel}</span>
                  <strong><Count value={result.bmr} format={formatNumber} /> {copy.kcalPerDay}</strong>
                </div>
              </div>

              <div className="energy-progress-block">
                <div className="energy-progress-head">
                  <span>{copy.compareHead} · {dateLabel}</span>
                  <strong>{canCompare ? `${formatNumber(loggedKcal)} / ${formatNumber(result.tdee)} kcal` : '—'}</strong>
                </div>
                <div className="energy-progress-track" aria-hidden="true">
                  <div className="energy-progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <p className="energy-progress-note">
                  {!canCompare
                    ? copy.compareNoData
                    : diff < 0
                      ? copy.compareUnder(formatNumber(Math.abs(diff)))
                      : diff === 0
                        ? copy.compareExact
                        : copy.compareOver(formatNumber(diff))}
                </p>
              </div>

              <div className="energy-macros-ref">
                <span className="energy-macros-title">{copy.macroRefTitle}</span>
                <div className="energy-macro-chips">
                  <span className="energy-macro-chip">{copy.protein} <strong>~<Count value={result.proteinGrams} format={formatNumber} /> g</strong></span>
                  <span className="energy-macro-chip">{copy.carbs} <strong>~<Count value={result.carbsGrams} format={formatNumber} /> g</strong></span>
                  <span className="energy-macro-chip">{copy.fat} <strong>~<Count value={result.fatGrams} format={formatNumber} /> g</strong></span>
                </div>
              </div>

              <p className="energy-disclaimer">
                {copy.disclaimer}{' '}
                <a className="inline-link" href={mifflinRefUrl} target="_blank" rel="noopener noreferrer">
                  {copy.sourceLink} <ArrowUpRight size={13} aria-hidden />
                </a>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  </Card>
}
