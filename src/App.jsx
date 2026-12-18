import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { useProgress, Progress } from '@react-three/drei'
import * as THREE from 'three'
import World from './World'
import Overlay from './ui/Overlay'
import { REEL, CODE, SCENE_H } from './night/tod'
import { CodeEditor } from './night/CodeEditor'
import { ReelOverlay } from './night/Reel'

// ?q=lite | low | medium | high overrides the default. Phones auto-run the butter-smooth "lite" preset;
// desktops run the fast "medium" preset so the garden blooms almost instantly — add ?q=high for the
// fullest version (more flowers, depth-of-field, a slower start).
const params = new URLSearchParams(window.location.search)
// More aggressive phone detection — includes small tablets, slow connections, and low-end devices
const isPhone = /Android|iPhone|iPad|iPod|mobile/i.test(navigator.userAgent) ||
                (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 1024) ||
                (navigator.hardwareConcurrency || 4) <= 4 || // 4 cores or less
                (navigator.deviceMemory || 8) <= 4 // 4GB RAM or less
const quality = params.get('q') || (isPhone ? 'lite' : 'medium')
console.info('[app] quality:', quality, 'isPhone:', isPhone)

/** covers the first moments (blank sky + download) with a soft sky, a "blooming" bar, then fades out
    as soon as the textures are ready — the garden is waiting underneath, so the reveal feels instant */
function Loader({ quality }) {
  const { active, progress } = useProgress()
  const [gone, setGone] = useState(false)
  const done = active === false && progress >= 100
  useEffect(() => {
    if (done) { const t = setTimeout(() => setGone(true), 300); return () => clearTimeout(t) }
  }, [done])

  const isPhone = /Android|iPhone|iPad|iPod|mobile/i.test(navigator.userAgent) ||
                  (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 1024) ||
                  (navigator.hardwareConcurrency || 4) <= 4 ||
                  (navigator.deviceMemory || 8) <= 4

  if (gone) return null

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 40, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 16, pointerEvents: 'none',
      transition: 'opacity .6s ease', opacity: done ? 0 : 1,
      background: 'linear-gradient(180deg, #e9d3c0 0%, #d6c2b4 40%, #9f8f86 75%, #5d6a5a 100%)',
      transform: isPhone ? 'scale(0.92)' : 'none'
    }}>
      <div style={{
        font: isPhone ? '500 italic 26px "Cormorant Garamond"' : '500 italic 34px "Cormorant Garamond"',
        color: '#fff', textShadow: '0 2px 12px rgba(60,30,10,.35)'
      }}>Where flowers dream</div>
      <div style={{
        font: '600 11px Manrope', letterSpacing: 5,
        color: 'rgba(255,255,255,.75)',
        animation: 'pulse 2s ease-in-out infinite'
      }}>BLOOMING… {Math.round(progress)}%</div>
      <style>{isPhone ? `
        .pulse { animation: pulse 2s ease-in-out infinite; }
        @keyframes pulse {
          0%, 100% { opacity: 0.7; }
          50% { opacity: 1; }
        }
        div[style*="border-radius"] {
          border: 2px solid rgba(255, 255, 255, 0.4) !important;
        }
      ` : ''}</style>
      <div style={{ width: 180, height: 4, borderRadius: 3, background: 'rgba(255,255,255,.4)', overflow: 'hidden' }}>
        <div style={{
          width: `${progress}%`, height: '100%', background: '#fff',
          transition: 'width .4s ease'
        }} />
      </div>
      {isPhone && <div style={{ fontSize: 11, color: 'rgba(255,255,255,.4)', marginTop: 8 }}>Optimizing for mobile...</div>}
    </div>
  )
}

export default function App() {
  const isPhone = /Android|iPhone|iPad|iPod|mobile/i.test(navigator.userAgent) ||
                  (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 1024) ||
                  (navigator.hardwareConcurrency || 4) <= 4 ||
                  (navigator.deviceMemory || 8) <= 4

  // Mobile gets a much lower initial resolution
  const canvasResolution = isPhone ? 0.75 : 2
  const maxDpr = quality === 'lite' ? 0.75 : 1.5

  return (
    <>
      {/* Placeholder background before canvas loads — prevents blank screen */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 5, display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(180deg, #e9d3c0 0%, #d6c2b4 40%, #9f8f86 75%, #5d6a5a 100%)',
        fontFamily: '"Cormorant Garamond", serif',
        opacity: quality === 'lite' ? 0.6 : 0.8,
        transition: 'opacity 0.4s ease'
      }}>
        <div style={{
          fontSize: isPhone ? '26px' : '34px', color: '#fff',
          textShadow: '0 2px 12px rgba(60,30,10,.35)',
          fontStyle: 'italic'
        }}>Where flowers dream</div>
      </div>
      <div style={CODE ? { position: 'fixed', left: 0, top: 0, width: '100%', height: SCENE_H } : { position: 'fixed', inset: 0 }}>
        <Canvas
          frameloop={REEL ? 'never' : 'always'}
          shadows={quality !== 'lite'}
          dpr={[canvasResolution, maxDpr]}
          camera={{ fov: CODE ? 48 : 55, near: 0.05, far: 2000, position: [26, 46, 118] }}
          gl={{ preserveDrawingBuffer: REEL, antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05, staggerRuns: quality === 'lite' }}
        >
          <Progress />
          <Suspense fallback={null}>
            <World quality={quality} />
          </Suspense>
        </Canvas>
      </div>
      <Loader quality={quality} />
      {CODE && <><style>{'html,body,#root{background:#000 !important}'}</style><CodeEditor /></>}
      {REEL ? <ReelOverlay /> : <Overlay />}
    </>
  )
}
