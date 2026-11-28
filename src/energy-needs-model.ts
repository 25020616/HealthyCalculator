export type BiologicalSex = 'male' | 'female'

export const activityLevels = [
  { id: 'sedentary', factor: 1.2 },
  { id: 'light', factor: 1.375 },
  { id: 'moderate', factor: 1.55 },
  { id: 'active', factor: 1.725 },
  { id: 'very-active', factor: 1.9 },
] as const

export type ActivityLevelId = (typeof activityLevels)[number]['id']

export type EnergyProfile = {
  sex: BiologicalSex
  age: string
  heightCm: string
  weightKg: string
  activity: ActivityLevelId
}

export const defaultEnergyProfile: EnergyProfile = {
  sex: 'male',
  age: '',
  heightCm: '',
  weightKg: '',
  activity: 'moderate',
}

export type EnergyNeedsResult =
  | { status: 'empty' }
  | { status: 'incomplete' }
  | { status: 'invalid'; field: 'age' | 'heightCm' | 'weightKg' }
  | { status: 'under-18'; age: number }
  | {
      status: 'ready'
      bmr: number
      tdee: number
      factor: number
      proteinGrams: number
      carbsGrams: number
      fatGrams: number
    }

const storageKey = 'healthy-calculator.energy-profile.v1'

function isActivityLevel(value: unknown): value is ActivityLevelId {
  return activityLevels.some(level => level.id === value)
}

export function loadEnergyProfile(): EnergyProfile {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return defaultEnergyProfile
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return defaultEnergyProfile
    const candidate = parsed as Partial<EnergyProfile>
    return {
      sex: candidate.sex === 'female' ? 'female' : 'male',
      age: typeof candidate.age === 'string' ? candidate.age : '',
      heightCm: typeof candidate.heightCm === 'string' ? candidate.heightCm : '',
      weightKg: typeof candidate.weightKg === 'string' ? candidate.weightKg : '',
      activity: isActivityLevel(candidate.activity) ? candidate.activity : 'moderate',
    }
  } catch {
    return defaultEnergyProfile
  }
}

export function storeEnergyProfile(profile: EnergyProfile) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(profile))
    return true
  } catch {
    return false
  }
}

export function calculateEnergyNeeds(profile: EnergyProfile): EnergyNeedsResult {
  const ageText = profile.age.trim()
  const heightText = profile.heightCm.trim()
  const weightText = profile.weightKg.trim()

  if (!ageText && !heightText && !weightText) return { status: 'empty' }
  if (!ageText || !heightText || !weightText) return { status: 'incomplete' }

  const age = Number(ageText)
  const heightCm = Number(heightText)
  const weightKg = Number(weightText)

  if (!Number.isFinite(age) || age < 1 || age > 120) return { status: 'invalid', field: 'age' }
  if (!Number.isFinite(heightCm) || heightCm < 50 || heightCm > 250) return { status: 'invalid', field: 'heightCm' }
  if (!Number.isFinite(weightKg) || weightKg < 15 || weightKg > 300) return { status: 'invalid', field: 'weightKg' }
  if (age < 18) return { status: 'under-18', age }

  const base = 10 * weightKg + 6.25 * heightCm - 5 * age + (profile.sex === 'male' ? 5 : -161)
  if (!Number.isFinite(base) || base <= 0) return { status: 'invalid', field: 'weightKg' }

  const factor = activityLevels.find(level => level.id === profile.activity)?.factor ?? 1.55
  const bmr = Math.round(base)
  const tdee = Math.round(base * factor)

  return {
    status: 'ready',
    bmr,
    tdee,
    factor,
    proteinGrams: Math.round((tdee * 0.2) / 4),
    carbsGrams: Math.round((tdee * 0.5) / 4),
    fatGrams: Math.round((tdee * 0.3) / 9),
  }
}
