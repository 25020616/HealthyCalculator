import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource/instrument-serif/400-italic.css'
import './styles.css'
import { App } from './App'
import { I18nProvider } from './i18n'

createRoot(document.getElementById('root')!).render(
  <StrictMode><MotionConfig reducedMotion="user"><I18nProvider><App /></I18nProvider></MotionConfig></StrictMode>,
)
