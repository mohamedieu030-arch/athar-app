import { createContext, useContext, useEffect, useState } from 'react'

const ThemeCtx = createContext({ night: false, setNight: () => {}, fonts: 'md', setFonts: () => {} })

export function ThemeProvider({ children }) {
  const [night, setNightState] = useState(() => localStorage.getItem('athar.night') === '1')
  const [fonts, setFonts] = useState(() => localStorage.getItem('athar.fonts') || 'md')

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('night', night)
    localStorage.setItem('athar.night', night ? '1' : '0')
    root.style.setProperty('--color-bg', night ? '21 17 12' : '250 248 245')
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', night ? '#15110c' : '#faf8f5')
  }, [night])

  useEffect(() => {
    localStorage.setItem('athar.fonts', fonts)
  }, [fonts])

  const setNight = (v) => setNightState(typeof v === 'function' ? v(night) : v)

  return (
    <ThemeCtx.Provider value={{ night, setNight, fonts, setFonts }}>
      {children}
    </ThemeCtx.Provider>
  )
}

export const useTheme = () => useContext(ThemeCtx)
