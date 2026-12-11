import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource/instrument-serif/400-italic.css'
import './styles.css'
import { App } from './App'
import { I18nProvider } from './i18n'

if (window.self !== window.top && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') {
  let crossOrigin = true
  try { crossOrigin = window.top?.location.origin !== window.location.origin } catch { crossOrigin = true }
  if (crossOrigin) {
    document.documentElement.style.display = 'none'
    try { window.top?.location.replace(window.location.href) } catch {}
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><MotionConfig reducedMotion="user"><I18nProvider><App /></I18nProvider></MotionConfig></StrictMode>,
)
