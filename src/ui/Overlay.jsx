import { useEffect, useState } from 'react'
import { useValley } from '../store'
import { setAmbience } from '../audio/ambience'
import { sm, DUR } from '../night/tod'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/manrope/600.css'

const Icon = {
  soundOn: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" /></svg>,
  soundOff: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M17 9.5l5 5M22 9.5l-5 5" fill="none" /></svg>,
  full: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" /></svg>,
}

/** reel-style captions on the live site, driven by scroll: the clock runs 17:40 -> 21:30 and the opening title drifts in */
function LiveCaptions() {
  const scrolled = useValley((s) => s.scrolled)
  const t = scrolled * DUR
  const [fontReady, setFontReady] = useState(false)
  useEffect(() => {
    let alive = true
    document.fonts.load('50px "Cormorant Garamond"').then(() => alive && setFontReady(true)).catch(() => {})
    return () => { alive = false }
  }, [])
  const mins = 17 * 60 + 40 + Math.round(sm(0, DUR, t) * 230)
  const clock = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}${t < 10 ? ' ☀' : ' ☾'}`
  const titleOn = fontReady && sm(0.05, 0.45, t) * (1 - sm(5.2, 6.0, t))
  return (
    <>
      <div style={{ position: 'absolute', top: 60, left: 0, right: 0, textAlign: 'center', font: '600 15px Manrope', letterSpacing: 5, opacity: sm(5, 6, t) * 0.85 * (1 - sm(15.5, 16.5, t)), textShadow: '0 1px 8px rgba(0,0,0,.4)', transition: 'opacity .4s' }}>{clock}</div>
      <div style={{ position: 'absolute', top: 130, left: 24, right: 24, textAlign: 'center', opacity: titleOn, transition: 'opacity .4s', textShadow: '0 2px 22px rgba(60,20,0,.45), 0 1px 3px rgba(0,0,0,.25)', color: '#fff' }}>
        <div style={{ font: '600 15px Manrope', letterSpacing: 6, opacity: 0.9, marginBottom: 14 }}>POV</div>
        <div style={{ font: '600 clamp(28px, 6vw, 50px)/1.02 "Cormorant Garamond"' }}>she loves flowers…</div>
        <div style={{ font: 'italic 500 clamp(18px, 4vw, 31px)/1.15 "Cormorant Garamond"', marginTop: 12 }}>so I coded her a garden<br />that never wilts</div>
      </div>
    </>
  )
}

export default function Overlay() {
  const { started, scrolled, focus, sound, set } = useValley()
  const toggleSound = () => { setAmbience(!sound); set({ sound: !sound }) }
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())

  return (
    <div className="ui">
      <header className="bar">
        <span className="brand">Where flowers dream<small>Step into a world that blooms with life</small></span>
        <nav>
          <button className="pill" onClick={toggleSound} aria-pressed={sound} title="Nature sounds">
            {sound ? Icon.soundOn : Icon.soundOff}<span>{sound ? 'Sound on' : 'Sound off'}</span>
          </button>
          <button className="pill icon" onClick={toggleFull} aria-label="Fullscreen" title="Fullscreen">{Icon.full}</button>
        </nav>
      </header>

      <div className={`scroll-hint ${started && scrolled < 0.02 && !focus ? 'on' : ''}`}>
        <span className="track"><span className="dot" /></span>
        <span>Scroll to wander · tap a flower</span>
      </div>

      <div className="journey" aria-hidden="true"><span style={{ transform: `scaleY(${scrolled})` }} /></div>

      <LiveCaptions />

      <div className={`focus-card ${focus ? 'on' : ''}`}>
        {focus && (
          <>
            <strong>{focus.name}</strong>
            <em>{focus.latin}</em>
            <button className="pill" onClick={() => set({ focus: null })}>Return to the path</button>
          </>
        )}
      </div>
    </div>
  )
}
