import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, DepthOfField } from '@react-three/postprocessing'
import { useRef } from 'react'
import { Terrain, Grass, SpriteFlowers, LeafSprites, SpriteScale, Sky, Clouds, SUN, FOG } from './world/Landscape'
import { Pollen, DriftingPetals, LightRays } from './world/Atmosphere'
import Flowers from './flowers/Flowers'
import PhotoFlowers from './garden/PhotoFlowers'
import Butterflies from './creatures/Butterflies'
import Rabbits from './creatures/Rabbits'
import CameraDirector from './camera/CameraDirector'
import { windUniforms } from './shaders/wind'
import { live, useValley } from './store'
import { REEL, reel, tod, DUR } from './night/tod'
import { applyTime } from './night/Reel'
import { NightGrade } from './night/NightGrade'
import Fireflies from './night/Fireflies'
import NightFlowers from './night/NightFlowers'
import FireflyHearts from './night/FireflyHearts'
import DayNightFlowers from './night/DayNightFlowers'
import RealGrass from './night/RealGrass'
import { ReelDriver, ReelCamera, updateOverlay } from './night/Reel'
import * as THREE from 'three'

const QUALITY = {
  lite: { flowers: 0.15, grass: 6000, sprites: 12000, leaves: 5000, butterflies: 3, shadows: 256, dof: false, fx: false },
  low: { flowers: 0.3, grass: 25000, sprites: 60000, leaves: 35000, butterflies: 8, shadows: 512, dof: false },
  medium: { flowers: 0.5, grass: 60000, sprites: 140000, leaves: 80000, butterflies: 12, shadows: 1024, dof: false },
  high: { flowers: 1, grass: 140000, sprites: 380000, leaves: 240000, butterflies: 24, shadows: 2048, dof: true },
}

function Clock() {
  useFrame((_, dt) => {
    live.time = REEL ? 40 + reel.t : live.time + Math.min(dt, 0.05)   // reel mode: time comes from the frame number
    windUniforms.uTime.value = live.time
    if (REEL) updateOverlay(reel.t)
  }, -10)
  return null
}

/** live mode: the walk drives a real day->sunset->night->"for you" cycle (like the reel, but tied to your scroll) */
function LiveNight() {
  const { scene } = useThree()
  useFrame(() => {
    if (REEL) return
    const p = useValley.getState().scrolled
    const t = p * DUR
    applyTime(t, scene)
    live.todT = t
  })
  return null
}

const SUNSET_C = new THREE.Color('#ff7a4a'), MOON_C = new THREE.Color('#bcd0ff')
/** warm sun whose shadow frustum follows the camera (rabbits and butterflies cast soft shadows) */
function Sun({ mapSize }) {
  const light = useRef()
  useFrame(({ camera }) => {
    const l = light.current
    if (!l) return
    l.target.position.set(camera.position.x, camera.position.y - 1, camera.position.z - 6)
    l.position.copy(l.target.position).addScaledVector(SUN, 40)
    l.target.updateMatrixWorld()
    const n = tod.uNight.value, d = tod.uDusk.value
    l.intensity = 2.3 * (1 - 0.35 * d) * (1 - 0.25 * n)
    l.color.set('#ffb877').lerp(SUNSET_C, d).lerp(MOON_C, n)
  })
  return (
    <directionalLight
      ref={light} intensity={2.3} color="#ffb877" castShadow={mapSize > 0}
      shadow-mapSize={[mapSize || 512, mapSize || 512]} shadow-bias={-0.0004} shadow-normalBias={0.02}
      shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={90}
    />
  )
}

const FX = new URLSearchParams(window.location.search).get('fx') !== '0' // ?fx=0 turns off post effects (debugging)

export default function World({ quality = 'high' }) {
  const q = QUALITY[quality] || QUALITY.high
  return (
    <>
      <Clock />
      <SpriteScale />
      <fog attach="fog" args={[FOG.color, FOG.near, FOG.far]} />
      <hemisphereLight args={['#ffd9b4', '#4f6a2a', 1.05]} />
      <Sun mapSize={q.shadows} />
      <Sky />
      <Clouds />
      <Terrain quality={quality} />
      <Grass count={REEL ? Math.round(q.grass * 0.5) : q.grass} quality={quality} />
      {REEL && !location.search.includes('nog') && <RealGrass />}
      <LeafSprites count={q.leaves} />
      <SpriteFlowers count={q.sprites} />
      {/* hand-built 3D species are now a supporting cast; the photo library leads */}
      {!REEL && <Flowers density={q.flowers * 0.5} />}
      <PhotoFlowers quality={quality} />
      {!REEL && <Rabbits />}
      {!location.search.includes('nob') && <Butterflies count={q.butterflies} />}
      <Pollen />
      <DriftingPetals />
      <LightRays />
      {!REEL && <LiveNight />}
      {REEL ? <><ReelDriver /><ReelCamera /></> : <CameraDirector />}
      {/* live mode walks the whole path, so the night content is spread across it; the reel keeps its own tighter ranges.
          "lite" (phones) scales the night cast down so it builds fast and runs butter-smooth */}
      <DayNightFlowers from={REEL ? 0.165 : 0.1} to={REEL ? 0.305 : 0.95} finale={REEL ? 0 : 1} />
      <NightFlowers count={REEL ? 300 : quality === 'lite' ? 180 : 600} from={REEL ? 0.185 : 0.1} to={REEL ? 0.4 : 0.98} />
      <Fireflies count={REEL ? 600 : quality === 'lite' ? 400 : 1200} from={REEL ? 0.17 : 0.1} to={REEL ? 0.42 : 0.98} />
      <FireflyHearts />
      {FX && q.fx !== false && quality !== 'lite' && <EffectComposer multisampling={quality === 'low' ? 2 : 4}>
        {q.dof ? <DepthOfField worldFocusDistance={4.5} worldFocusRange={9} bokehScale={2.2} /> : <></>}
        <NightGrade />
        {q.dof ? <Bloom mipmapBlur luminanceThreshold={0.82} luminanceSmoothing={0.25} intensity={0.45} radius={0.65} /> : <></>}
        <Vignette eskil={false} offset={0.35} darkness={0.42} />
      </EffectComposer>}
    </>
  )
}
