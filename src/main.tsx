import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

declare global {
  interface Window {
    gitmyth: {
      help: () => void
      summon: (username: string) => void
      formula: () => void
    }
  }
}

let hasLoggedEasterEgg = false

if (!hasLoggedEasterEgg) {
  hasLoggedEasterEgg = true
  console.log(
    '%c ⚔️ GITMYTH // 2026 EDITION ',
    'background: #00FF00; color: #050505; font-weight: 800; font-size: 13px; padding: 4px 10px; border-radius: 4px;'
  )
  console.log(
    '%cWelcome, Netlify Judge! Try unwrapping @biilmann or @wadewegner — or run gitmyth.help() right here in the console.',
    'color: #A3A3A3; font-size: 12px; line-height: 1.5;'
  )
  console.groupCollapsed(
    '%c▶ GitMyth Stack & RPG Math',
    'color: #00FF00; font-size: 11px;'
  )
  console.log(
    'Primitives: Netlify Edge Functions (OG Meta), Netlify Functions (Unwrap, Leaderboard, Dynamic SVG/PNG Card), Netlify DB (Postgres)'
  )
  console.log(
    'XP Formula: (Commits × 10) + (Active Days × 25) + (Streak × 50) + (Stars × 5)'
  )
  console.log('Level Curve: floor(sqrt(XP) / 6), capped at Lv. 99')
  console.groupEnd()
}

window.gitmyth = {
  help: () => {
    console.log(
      '%cGitMyth console commands',
      'color:#00FF00;font-weight:700;font-size:13px;'
    )
    console.log('gitmyth.summon("biilmann")  // unwrap a GitHub handle')
    console.log('gitmyth.summon("wadewegner")')
    console.log('gitmyth.formula()          // XP and level math')
  },
  summon: (username: string) => {
    window.dispatchEvent(
      new CustomEvent('gitmyth:summon', { detail: { username } })
    )
  },
  formula: () => {
    console.log(
      '%cXP = (Commits × 10) + (Active Days × 25) + (Streak × 50) + (Stars × 5)',
      'color:#00FF00;font-weight:700;font-size:12px;'
    )
    console.log(
      '%cLevel = floor(sqrt(XP) / 6), capped at 99',
      'color:#00FF00;font-weight:700;font-size:12px;'
    )
  },
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
