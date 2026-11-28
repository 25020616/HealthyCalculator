import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { appTranslations } from './i18n-app'
import { componentTranslations } from './i18n-components'
import { basisTranslations } from './food-labels'

export { foodBasis, foodName } from './food-labels'

export const locales = ['vi', 'en', 'ja', 'ko'] as const
export type Locale = typeof locales[number]
export type Translations = Record<string, readonly [english: string, japanese: string, korean: string]>

const localeNames: Record<Locale, string> = { vi: 'vi-VN', en: 'en-US', ja: 'ja-JP', ko: 'ko-KR' }
const localeIndex = { en: 0, ja: 1, ko: 2 } as const
const storageKey = 'healthy-calculator.language.v1'
const translations = { ...componentTranslations, ...basisTranslations, ...appTranslations }
const isLocale = (value: unknown): value is Locale => locales.some(locale => locale === value)
type TranslationValues = Record<string, string | number>
export type Translate = (key: string, values?: TranslationValues) => string
type DateOptions = Intl.DateTimeFormatOptions
type I18n = {
  t: Translate
  locale: Locale
  setLocale: (locale: Locale) => void
  formatNumber: (value: number) => string
  formatDate: (value: Date, options?: DateOptions) => string
}

function storedLocale(): Locale {
  try {
    const current = localStorage.getItem(storageKey)
    return isLocale(current) ? current : 'vi'
  } catch {
    return 'vi'
  }
}

function makeI18n(locale: Locale, setLocale: (locale: Locale) => void): I18n {
  const language = localeNames[locale]
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 1 })
  const dateFormats = new Map<string, Intl.DateTimeFormat>()
  return {
    locale, setLocale,
    t(key, values) {
      const translated = locale === 'vi' || !Object.hasOwn(translations, key)
        ? key
        : translations[key][localeIndex[locale]]
      if (!values) return translated
      return translated.replace(/\{(\w+)\}/g, (token, name: string) => {
        if (!Object.hasOwn(values, name)) return token
        const value = values[name]
        return typeof value === 'number' ? number.format(value) : value
      })
    },
    formatNumber: value => number.format(value),
    formatDate(value, options) {
      const key = JSON.stringify(options ?? {})
      let formatter = dateFormats.get(key)
      if (!formatter) {
        formatter = new Intl.DateTimeFormat(language, options)
        dateFormats.set(key, formatter)
      }
      return formatter.format(value)
    },
  }
}

const I18nContext = createContext<I18n>(makeI18n('vi', () => {}))
export function useI18n() {
  return useContext(I18nContext)
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(storedLocale)
  const value = useMemo(() => makeI18n(locale, setLocale), [locale])
  useEffect(() => {
    document.documentElement.lang = locale
    try { localStorage.setItem(storageKey, locale) } catch { /* language still works for this tab */ }
  }, [locale])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
