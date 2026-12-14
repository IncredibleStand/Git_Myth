import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RateLimitWhy, isRateLimitMessage } from './RateLimitWhy'
import type { ContributionWeek, Hero } from '../types'

interface QuestRealm3DProps {
  hero: Hero
  friendHero?: Hero | null
  compact?: boolean
  fullScreen?: boolean
  onClose?: () => void
}

interface HoverInfo {
  owner: string
  date: string
  count: number
  level: number
  x: number
  y: number
}

const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const MONTHS_SHORT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
]

const LEVEL_COLORS = ['#212832', '#196c3b', '#26a641', '#39d353', '#00FF00']

const CONTRIBUTION_START = new Date(Date.UTC(2025, 11, 28))

function contributionDate(week: number, day: number): Date {
  const date = new Date(CONTRIBUTION_START)
  date.setUTCDate(date.getUTCDate() + week * 7 + day)
  return date
}

function fallbackWeeks(hero: Hero): ContributionWeek[] {
  if (hero.contribution_weeks && hero.contribution_weeks.length > 0) {
    return hero.contribution_weeks
  }
  // No calendar data: render an honest empty grid instead of inventing activity.
  return Array.from({ length: 53 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => ({
      date: contributionDate(week, day).toISOString().slice(0, 10),
      count: 0,
      level: 0,
    }))
  )
}

function monthRange(weeks: ContributionWeek[], month: number): [number, number] {
  const start = Math.floor((month / 12) * weeks.length)
  const end = Math.max(start, Math.floor(((month + 1) / 12) * weeks.length) - 1)
  return [start, end]
}

function monthStats(weeks: ContributionWeek[], month: number) {
  const [start, end] = monthRange(weeks, month)
  let commits = 0
  let peak = 0
  let peakDate = ''
  for (let week = start; week <= end; week += 1) {
    for (const day of weeks[week] ?? []) {
      if (!day.date.startsWith('2026')) continue
      const parsed = new Date(`${day.date}T00:00:00Z`)
      if (parsed.getUTCMonth() !== month) continue
      commits += day.count
      if (day.count > peak) {
        peak = day.count
        peakDate = day.date
      }
    }
  }
  return { commits, peak, peakDate }
}

function fullDate(date: string) {
  if (!date) return ''
  const parsed = new Date(`${date}T00:00:00Z`)
  return parsed.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function intensityLabel(level: number) {
  if (level === 0) return 'Rest Day'
  if (level === 1) return 'Steady'
  if (level === 2) return 'High Activity'
  if (level === 3) return 'Peak Output'
  return 'Legendary'
}

function makeTextSprite(text: string, color: string, scale: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.font = '700 54px "Space Grotesk", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(text, 256, 64)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(scale, scale * 0.25, 1)
  return sprite
}

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    const material = mesh.material as
      | THREE.Material
      | THREE.Material[]
      | undefined
    const disposeMaterial = (entry: THREE.Material) => {
      const mapped = entry as THREE.Material & { map?: THREE.Texture | null }
      mapped.map?.dispose()
      entry.dispose()
    }
    if (Array.isArray(material)) {
      material.forEach(disposeMaterial)
    } else if (material) {
      disposeMaterial(material)
    }
  })
}

export function QuestRealm3D({
  hero: initialHero,
  friendHero: initialFriendHero = null,
  compact = false,
  fullScreen = false,
  onClose,
}: QuestRealm3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const heroMarkerRef = useRef<HTMLDivElement>(null)
  const friendMarkerRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<{
    select: (month: number | null) => void
    clear: () => void
  } | null>(null)
  const [hero, setHero] = useState<Hero>(initialHero)
  const [activeMonth, setActiveMonth] = useState<number | null>(null)
  const [hovered, setHovered] = useState<HoverInfo | null>(null)
  const [inspected, setInspected] = useState<HoverInfo | null>(null)
  const [showHint, setShowHint] = useState(true)
  const [failed, setFailed] = useState(false)
  const [heroAvatarFailed, setHeroAvatarFailed] = useState(false)
  const [friendAvatarFailed, setFriendAvatarFailed] = useState(false)
  const [challengerHero, setChallengerHero] = useState<Hero | null>(
    initialFriendHero
  )
  const [vsInputOpen, setVsInputOpen] = useState(false)
  const [vsInput, setVsInput] = useState('')
  const [vsLoading, setVsLoading] = useState(false)
  const [vsError, setVsError] = useState<string | null>(null)
  const [quickPicks, setQuickPicks] = useState<string[]>([])
  const [hydratingHero, setHydratingHero] = useState(
    !initialHero.contribution_weeks?.length
  )
  const [hydratingOpponent, setHydratingOpponent] = useState(false)
  const hydratingRef = useRef(hydratingHero || hydratingOpponent)

  useEffect(() => {
    hydratingRef.current = hydratingHero || hydratingOpponent
  }, [hydratingHero, hydratingOpponent])

  const opponent = challengerHero

  useEffect(() => {
    setHero(initialHero)
  }, [initialHero])

  useEffect(() => {
    setChallengerHero(initialFriendHero)
  }, [initialFriendHero])

  useEffect(() => {
    if (
      hero.daily_contributions?.length &&
      hero.contribution_weeks?.length
    ) {
      setHydratingHero(false)
      return
    }
    let cancelled = false
    setHydratingHero(true)
    fetch(`/api/unwrap?u=${encodeURIComponent(hero.username)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: hero.username }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { hero?: Hero } | null) => {
        if (
          !cancelled &&
          data?.hero &&
          data.hero.username.toLowerCase() === hero.username.toLowerCase() &&
          (data.hero.daily_contributions?.length ||
            data.hero.contribution_weeks?.length)
        ) {
          setHero(data.hero)
        }
      })
      .catch(() => {
        // Keep the honest empty grid if the calendar cannot be loaded.
      })
      .finally(() => {
        if (!cancelled) setHydratingHero(false)
      })
    return () => {
      cancelled = true
    }
  }, [
    hero.username,
    hero.daily_contributions,
    hero.contribution_weeks,
  ])

  useEffect(() => {
    if (!challengerHero) {
      setHydratingOpponent(false)
      return
    }
    if (
      challengerHero.daily_contributions?.length &&
      challengerHero.contribution_weeks?.length
    ) {
      setHydratingOpponent(false)
      return
    }
    let cancelled = false
    const requested = challengerHero.username
    setHydratingOpponent(true)
    fetch(`/api/unwrap?u=${encodeURIComponent(requested)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: requested }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { hero?: Hero } | null) => {
        if (
          !cancelled &&
          data?.hero &&
          data.hero.username.toLowerCase() === requested.toLowerCase() &&
          data.hero.daily_contributions?.length
        ) {
          setChallengerHero(data.hero)
        }
      })
      .catch(() => {
        // Keep the current opponent on failure.
      })
      .finally(() => {
        if (!cancelled) setHydratingOpponent(false)
      })
    return () => {
      cancelled = true
    }
  }, [challengerHero])

  useEffect(() => {
    setHeroAvatarFailed(false)
  }, [hero.avatar_url])

  useEffect(() => {
    setFriendAvatarFailed(false)
  }, [opponent?.avatar_url])

  useEffect(() => {
    if (!vsInputOpen) return
    let cancelled = false
    fetch('/api/leaderboard')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: { legends?: Hero[]; developers?: Hero[] } | null
        ) => {
          if (cancelled || !data) return
          const roster = data.legends ?? data.developers ?? []
          setQuickPicks(
            roster
              .map((entry) => entry.username)
              .filter(
                (username) =>
                  username.toLowerCase() !== hero.username.toLowerCase()
              )
              .slice(0, 4)
          )
        }
      )
      .catch(() => {
        // Quick picks are optional.
      })
    return () => {
      cancelled = true
    }
  }, [vsInputOpen, hero.username])

  const compareFriend = async () => {
    const clean = vsInput.trim().replace(/^@+/, '').toLowerCase()
    if (!clean || vsLoading) return
    setVsLoading(true)
    setVsError(null)
    try {
      const res = await fetch(`/api/unwrap?u=${encodeURIComponent(clean)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: clean }),
      })
      const data = (await res.json()) as { hero?: Hero; error?: string }
      if (!res.ok || !data.hero) {
        throw new Error(data.error || `Could not summon @${clean}.`)
      }
      if (data.hero.username.toLowerCase() !== clean) {
        throw new Error(`Summoning mismatch for @${clean}. Try again.`)
      }
      setChallengerHero(data.hero)
      setVsInputOpen(false)
      setVsInput('')
    } catch (err) {
      setVsError(
        err instanceof Error ? err.message : 'Could not summon that legend.'
      )
    } finally {
      setVsLoading(false)
    }
  }

  useEffect(() => {
    if (!showHint) return
    const timer = window.setTimeout(() => setShowHint(false), 4000)
    return () => window.clearTimeout(timer)
  }, [showHint])

  const isTouchDevice =
    typeof window !== 'undefined' &&
    window.matchMedia('(pointer: coarse)').matches

  const heroWeeks = fallbackWeeks(hero)
  const friendWeeks = opponent ? fallbackWeeks(opponent) : null

  const setChapter = useCallback((month: number | null) => {
    setActiveMonth(month)
    apiRef.current?.select(month)
  }, [])

  const stats =
    activeMonth === null ? null : monthStats(heroWeeks, activeMonth)
  const friendStats =
    activeMonth !== null && friendWeeks
      ? monthStats(friendWeeks, activeMonth)
      : null
  const monthCommitVolumes = MONTHS_SHORT.map(
    (_, index) => monthStats(heroWeeks, index).commits
  )
  const maxMonthVolume = Math.max(1, ...monthCommitVolumes)

  const dockTitle =
    activeMonth === null
      ? '2026 Full Year'
      : `${MONTHS_FULL[activeMonth].toUpperCase()} 2026 • ${stats?.commits ?? 0} ${(stats?.commits ?? 0) === 1 ? 'Commit' : 'Commits'}${friendStats ? ` • VS ${friendStats.commits}` : ''}`

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      setFailed(true)
      return
    }

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#070709')
    scene.fog = new THREE.FogExp2('#070709', 0.008)

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 500)
    camera.position.set(28, 22, 34)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.5 : 2))
    renderer.setClearColor('#070709', 1)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.35
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.cursor = 'grab'
    container.appendChild(renderer.domElement)

    const starCanvas = document.createElement('canvas')
    starCanvas.width = 64
    starCanvas.height = 64
    const starCtx = starCanvas.getContext('2d')
    if (starCtx) {
      const gradient = starCtx.createRadialGradient(32, 32, 0, 32, 32, 32)
      gradient.addColorStop(0, 'rgba(255,255,255,1)')
      gradient.addColorStop(0.28, 'rgba(255,255,255,0.95)')
      gradient.addColorStop(0.55, 'rgba(220,235,255,0.35)')
      gradient.addColorStop(1, 'rgba(255,255,255,0)')
      starCtx.fillStyle = gradient
      starCtx.fillRect(0, 0, 64, 64)
    }
    const starTexture = new THREE.CanvasTexture(starCanvas)
    starTexture.needsUpdate = true

    const starField = new THREE.Group()
    scene.add(starField)

    const makeStarShell = (
      count: number,
      size: number,
      radiusMin: number,
      radiusMax: number,
      bright: boolean
    ) => {
      const positions = new Float32Array(count * 3)
      const colors = new Float32Array(count * 3)
      const palette = ['#FFFFFF', '#FFF5E8', '#E4EEFF']
      for (let index = 0; index < count; index += 1) {
        const radius = radiusMin + Math.random() * (radiusMax - radiusMin)
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(2 * Math.random() - 1)
        positions[index * 3] = radius * Math.sin(phi) * Math.cos(theta)
        positions[index * 3 + 1] = radius * Math.cos(phi)
        positions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
        const color = new THREE.Color(
          palette[Math.floor(Math.random() * palette.length)]
        )
        const brightness = bright
          ? 0.85 + Math.random() * 0.15
          : 0.45 + Math.random() * 0.5
        colors[index * 3] = color.r * brightness
        colors[index * 3 + 1] = color.g * brightness
        colors[index * 3 + 2] = color.b * brightness
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      const material = new THREE.PointsMaterial({
        size,
        map: starTexture,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      })
      const points = new THREE.Points(geometry, material)
      starField.add(points)
      return { points, material }
    }

    const fineStars = makeStarShell(1800, 0.45, 45, 135, false)
    const brightStars = makeStarShell(260, 1.15, 50, 120, true)

    scene.add(new THREE.AmbientLight(0xffffff, 1.15))
    scene.add(new THREE.HemisphereLight(0xeef6ff, 0x1a2620, 0.95))
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.65)
    keyLight.position.set(18, 32, 24)
    scene.add(keyLight)
    const rimLight = new THREE.DirectionalLight(0xb8ffd0, 0.95)
    rimLight.position.set(-22, 20, -18)
    scene.add(rimLight)

    const maxCount = Math.max(
      1,
      ...heroWeeks.flat().map((day) => day.count),
      ...(friendWeeks ? friendWeeks.flat().map((day) => day.count) : [])
    )
    const columns = heroWeeks.length
    const centerX = (columns - 1) / 2
    const friendOffsetZ = opponent ? -10.5 : 0

    const buildGraph = (weeks: ContributionWeek[], offsetZ: number) => {
      const plinthGeometry = new THREE.BoxGeometry(columns + 2, 0.4, 9)
      const plinthMaterial = new THREE.MeshStandardMaterial({
        color: '#0d1117',
        roughness: 0.88,
        metalness: 0.12,
      })
      const plinth = new THREE.Mesh(plinthGeometry, plinthMaterial)
      plinth.position.set(0, -0.2, offsetZ)
      scene.add(plinth)

      const gridPositions: number[] = []
      for (let week = 0; week <= columns; week += 1) {
        const x = week - centerX - 0.5
        gridPositions.push(x, 0.02, offsetZ - 4.5, x, 0.02, offsetZ + 4.5)
      }
      for (let day = 0; day <= 7; day += 1) {
        const z = day - 3.5 + offsetZ
        gridPositions.push(-centerX - 0.5, 0.02, z, centerX + 0.5, 0.02, z)
      }
      const gridGeometry = new THREE.BufferGeometry()
      gridGeometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(gridPositions, 3)
      )
      const gridMaterial = new THREE.LineBasicMaterial({
        color: '#1f2937',
        transparent: true,
        opacity: 0.65,
      })
      scene.add(new THREE.LineSegments(gridGeometry, gridMaterial))

      const barGeometry = new THREE.BoxGeometry(0.72, 1, 0.72)
      const barMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.38,
        metalness: 0.08,
      })
      const mesh = new THREE.InstancedMesh(
        barGeometry,
        barMaterial,
        weeks.length * 7
      )
      const matrix = new THREE.Matrix4()
      const position = new THREE.Vector3()
      const scale = new THREE.Vector3()
      const baseColors: THREE.Color[] = []
      const heights: number[] = []
      const basePositions: THREE.Vector3[] = []

      weeks.forEach((week, weekIndex) => {
        week.forEach((day, dayIndex) => {
          const index = weekIndex * 7 + dayIndex
          const height =
            day.level === 0 ? 0.18 : 0.35 + (day.count / maxCount) * 3.85
          heights.push(height)
          position.set(weekIndex - centerX, height / 2, dayIndex - 3 + offsetZ)
          basePositions.push(position.clone())
          scale.set(1, height, 1)
          matrix.compose(position, new THREE.Quaternion(), scale)
          mesh.setMatrixAt(index, matrix)
          const color = new THREE.Color(LEVEL_COLORS[day.level] ?? LEVEL_COLORS[0])
          baseColors.push(color)
          mesh.setColorAt(index, color)
        })
      })
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      scene.add(mesh)

      return { mesh, baseColors, heights, basePositions, offsetZ }
    }

    const heroGraph = buildGraph(heroWeeks, 0)
    const friendGraph = opponent
      ? buildGraph(friendWeeks ?? fallbackWeeks(opponent), friendOffsetZ)
      : null

    const graphLight = new THREE.PointLight('#00FF00', 2.2, 45)
    graphLight.position.set(0, 6, opponent ? -5 : 0)
    scene.add(graphLight)

    // Month labels along the front plinth edge
    for (let month = 0; month < 12; month += 1) {
      const [start] = monthRange(heroWeeks, month)
      const label = makeTextSprite(
        MONTHS_SHORT[month],
        '#9ca3af',
        2.1
      )
      label.position.set(start - centerX, 0.35, 4.7)
      scene.add(label)
    }

    // Day-of-week labels along the left edge
    ;[
      { day: 1, label: 'Mon' },
      { day: 3, label: 'Wed' },
      { day: 5, label: 'Fri' },
    ].forEach((entry) => {
      const label = makeTextSprite(entry.label, '#9ca3af', 1.5)
      label.position.set(-centerX - 1.6, 0.35, entry.day - 3)
      scene.add(label)
    })

    const hoverGeometry = new THREE.EdgesGeometry(
      new THREE.BoxGeometry(0.8, 1, 0.8)
    )
    const hoverMaterial = new THREE.LineBasicMaterial({
      color: '#00FF00',
      transparent: true,
      opacity: 0.95,
    })
    const hoverBox = new THREE.LineSegments(hoverGeometry, hoverMaterial)
    hoverBox.visible = false
    scene.add(hoverBox)

    const monthLight = new THREE.PointLight('#00FF00', 0, 16, 2)
    scene.add(monthLight)

    const isNarrow = window.innerWidth < 768
    const overviewLook = new THREE.Vector3(0, 1.6, opponent ? -5 : 0)
    const baseRadius = opponent ? 54 : 44
    const overviewRadius = Math.min(
      68,
      baseRadius * Math.max(1, isNarrow ? 768 / window.innerWidth : 1)
    )

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.enablePan = true
    controls.enableZoom = true
    controls.screenSpacePanning = true
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    }
    controls.minDistance = 8
    controls.maxDistance = 68
    controls.maxPolarAngle = Math.PI * 0.47
    controls.rotateSpeed = 0.8
    controls.zoomSpeed = 0.9
    controls.panSpeed = 0.8
    controls.autoRotateSpeed = 0.4
    controls.target.copy(overviewLook)

    const placeCamera = (
      look: THREE.Vector3,
      radius: number,
      theta: number,
      phi: number
    ) => {
      camera.position.set(
        look.x + radius * Math.sin(phi) * Math.cos(theta),
        look.y + radius * Math.cos(phi),
        look.z + radius * Math.sin(phi) * Math.sin(theta)
      )
      controls.target.copy(look)
      controls.update()
    }
    placeCamera(overviewLook, overviewRadius, 0.55, 1.05)

    let lastInteraction = performance.now() - 3000
    controls.autoRotate = true

    const flightRef: {
      current: null | {
        fromTarget: THREE.Vector3
        fromPosition: THREE.Vector3
        toTarget: THREE.Vector3
        toPosition: THREE.Vector3
        started: number
      }
    } = { current: null }

    const flyTo = (
      look: THREE.Vector3,
      radius: number,
      theta: number,
      phi: number
    ) => {
      const position = new THREE.Vector3(
        look.x + radius * Math.sin(phi) * Math.cos(theta),
        look.y + radius * Math.cos(phi),
        look.z + radius * Math.sin(phi) * Math.sin(theta)
      )
      controls.autoRotate = false
      lastInteraction = performance.now()
      flightRef.current = {
        fromTarget: controls.target.clone(),
        fromPosition: camera.position.clone(),
        toTarget: look.clone(),
        toPosition: position,
        started: performance.now(),
      }
    }

    const applyMonthHighlight = (month: number | null) => {
      const paint = (
        graph: typeof heroGraph,
        weeks: ContributionWeek[]
      ) => {
        const [start, end] =
          month === null ? [0, -1] : monthRange(weeks, month)
        graph.baseColors.forEach((color, index) => {
          const week = Math.floor(index / 7)
          const active = month !== null && week >= start && week <= end
          graph.mesh.setColorAt(
            index,
            active ? new THREE.Color('#ffffff') : color
          )
        })
        if (graph.mesh.instanceColor) {
          graph.mesh.instanceColor.needsUpdate = true
        }
      }
      paint(heroGraph, heroWeeks)
      if (friendGraph && friendWeeks) paint(friendGraph, friendWeeks)
    }

    const selectMonth = (month: number | null) => {
      if (month === null) {
        flyTo(overviewLook, overviewRadius, 0.55, 1.05)
        applyMonthHighlight(null)
        monthLight.userData.active = false
        monthLight.intensity = 0
        return
      }
      const [start, end] = monthRange(heroWeeks, month)
      const xCenter = (start + end) / 2 - centerX
      const look = new THREE.Vector3(xCenter, 1.6, opponent ? -5 : 0)
      flyTo(look, isNarrow ? 20 : 16, 0.55, 1.02)
      applyMonthHighlight(month)
      monthLight.position.set(xCenter, 4, 0)
      monthLight.userData.active = true
      monthLight.intensity = 6
    }

    // Distinguish taps from orbits and multi-touch gestures
    const activePointers = new Map<
      number,
      { x: number; y: number; moved: number }
    >()
    let multiTouch = false
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()

    const graphTargets: THREE.Object3D[] = friendGraph
      ? [heroGraph.mesh, friendGraph.mesh]
      : [heroGraph.mesh]

    const inspectAt = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(graphTargets, false)
      if (hits.length === 0) {
        hoverBox.visible = false
        renderer.domElement.style.cursor = 'grab'
        return null
      }
      const hit = hits[0]
      const instance = hit.instanceId ?? 0
      const isFriend = Boolean(friendGraph && hit.object === friendGraph.mesh)
      const weeks = isFriend && friendWeeks ? friendWeeks : heroWeeks
      const subject = isFriend && opponent ? opponent : hero
      const weekIndex = Math.floor(instance / 7)
      const dayIndex = instance % 7
      const day = weeks[weekIndex]?.[dayIndex]
      if (!day) return null
      const graph = isFriend && friendGraph ? friendGraph : heroGraph
      const height = graph.heights[instance] ?? 0.2
      hoverBox.position.set(
        weekIndex - centerX,
        height / 2,
        dayIndex - 3 + graph.offsetZ
      )
      hoverBox.scale.set(1, height, 1)
      hoverBox.visible = true
      renderer.domElement.style.cursor = 'pointer'
      return {
        owner: subject.username,
        date: day.date,
        count: day.count,
        level: day.level,
        x: clientX - rect.left,
        y: clientY - rect.top,
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      activePointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
        moved: 0,
      })
      if (activePointers.size >= 2) multiTouch = true
    }

    const onPointerMove = (event: PointerEvent) => {
      const entry = activePointers.get(event.pointerId)
      if (entry) {
        entry.moved += Math.hypot(
          event.clientX - entry.x,
          event.clientY - entry.y
        )
        entry.x = event.clientX
        entry.y = event.clientY
      }
      if (event.pointerType === 'mouse' && event.buttons === 0) {
        setHovered(inspectAt(event.clientX, event.clientY))
      }
    }

    const onPointerUp = (event: PointerEvent) => {
      const entry = activePointers.get(event.pointerId)
      activePointers.delete(event.pointerId)
      if (!entry) return
      if (activePointers.size === 0) {
        if (!multiTouch && entry.moved < 8) {
          const info = inspectAt(event.clientX, event.clientY)
          if (info) {
            setInspected(info)
            setHovered(null)
          }
        }
        multiTouch = false
      }
    }

    const onPointerLeave = () => {
      setHovered(null)
      hoverBox.visible = false
      renderer.domElement.style.cursor = 'grab'
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('pointercancel', onPointerUp)
    renderer.domElement.addEventListener('pointerleave', onPointerLeave)

    const onControlStart = () => {
      controls.autoRotate = false
      flightRef.current = null
      lastInteraction = performance.now()
      setShowHint(false)
    }
    const onControlEnd = () => {
      lastInteraction = performance.now()
    }
    controls.addEventListener('start', onControlStart)
    controls.addEventListener('end', onControlEnd)

    apiRef.current = {
      select: selectMonth,
      clear: () => {
        hoverBox.visible = false
        renderer.domElement.style.cursor = 'grab'
      },
    }

    const resize = () => {
      const width = container.clientWidth
      const height = container.clientHeight
      if (width === 0 || height === 0) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(container)

    const startTime = performance.now()
    let frame = 0

    const heroAnchor = new THREE.Object3D()
    heroAnchor.position.set(-centerX + 5, 6.6, 0)
    scene.add(heroAnchor)
    const friendAnchor = opponent ? new THREE.Object3D() : null
    if (friendAnchor) {
      friendAnchor.position.set(-centerX + 5, 6.6, friendOffsetZ)
      scene.add(friendAnchor)
    }

    const projected = new THREE.Vector3()
    const cameraDirection = new THREE.Vector3()
    const toAnchor = new THREE.Vector3()
    const waveMatrix = new THREE.Matrix4()
    const waveScale = new THREE.Vector3()
    const wavePosition = new THREE.Vector3()
    const waveColor = new THREE.Color()
    const waveLow = new THREE.Color('#063B14')
    const waveMid = new THREE.Color('#00C832')
    const waveHigh = new THREE.Color('#00FF00')
    const identityQuaternion = new THREE.Quaternion()
    let wasHydrating = false

    const paintWave = (
      graph: typeof heroGraph,
      elapsed: number
    ) => {
      graph.basePositions.forEach((base, index) => {
        const weekIndex = Math.floor(index / 7)
        const dayIndex = index % 7
        const wave =
          Math.sin(weekIndex * 0.35 - elapsed * 4.2) * 0.5 +
          Math.cos(dayIndex * 0.85 + elapsed * 3.1) * 0.35 +
          0.85
        const beat = Math.pow(Math.max(0.12, wave * 0.55), 1.6)
        const height = 0.22 + beat * 2.8
        wavePosition.set(base.x, height / 2, base.z)
        waveScale.set(1, height, 1)
        waveMatrix.compose(wavePosition, identityQuaternion, waveScale)
        graph.mesh.setMatrixAt(index, waveMatrix)
        const tone = Math.min(1, beat)
        if (tone < 0.5) {
          waveColor.copy(waveLow).lerp(waveMid, tone * 2)
        } else {
          waveColor.copy(waveMid).lerp(waveHigh, (tone - 0.5) * 2)
        }
        graph.mesh.setColorAt(index, waveColor)
      })
      graph.mesh.instanceMatrix.needsUpdate = true
      if (graph.mesh.instanceColor) graph.mesh.instanceColor.needsUpdate = true
    }

    const restoreGraph = (graph: typeof heroGraph) => {
      graph.basePositions.forEach((base, index) => {
        const height = graph.heights[index] ?? 0.2
        wavePosition.set(base.x, height / 2, base.z)
        waveScale.set(1, height, 1)
        waveMatrix.compose(wavePosition, identityQuaternion, waveScale)
        graph.mesh.setMatrixAt(index, waveMatrix)
        graph.mesh.setColorAt(index, graph.baseColors[index])
      })
      graph.mesh.instanceMatrix.needsUpdate = true
      if (graph.mesh.instanceColor) graph.mesh.instanceColor.needsUpdate = true
    }

    const placeMarker = (
      anchor: THREE.Object3D | null,
      element: HTMLDivElement | null
    ) => {
      if (!anchor || !element) return
      projected.copy(anchor.position).project(camera)
      camera.getWorldDirection(cameraDirection)
      toAnchor.copy(anchor.position).sub(camera.position)
      const inFront = toAnchor.dot(cameraDirection) > 0
      const x = (projected.x * 0.5 + 0.5) * container.clientWidth
      const y = (-projected.y * 0.5 + 0.5) * container.clientHeight
      element.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`
      element.style.opacity = inFront ? '1' : '0'
    }

    const animate = () => {
      frame = requestAnimationFrame(animate)
      const elapsed = (performance.now() - startTime) * 0.001
      const now = performance.now()

      const hydrating = hydratingRef.current
      if (hydrating) {
        paintWave(heroGraph, elapsed)
        if (friendGraph) paintWave(friendGraph, elapsed)
        wasHydrating = true
      } else if (wasHydrating) {
        restoreGraph(heroGraph)
        if (friendGraph) restoreGraph(friendGraph)
        wasHydrating = false
      }

      starField.rotation.y += 0.00018
      fineStars.material.opacity = 0.78 + Math.sin(elapsed * 0.7) * 0.08
      brightStars.material.opacity =
        0.88 + Math.sin(elapsed * 0.9 + 1.4) * 0.1
      const flight = flightRef.current
      if (flight) {
        const progress = Math.min(1, (now - flight.started) / 900)
        const ease = 1 - Math.pow(1 - progress, 3)
        controls.target.lerpVectors(
          flight.fromTarget,
          flight.toTarget,
          ease
        )
        camera.position.lerpVectors(
          flight.fromPosition,
          flight.toPosition,
          ease
        )
        if (progress >= 1) flightRef.current = null
      }
      if (!flight && now - lastInteraction > 2600) controls.autoRotate = true
      controls.update()

      placeMarker(heroAnchor, heroMarkerRef.current)
      placeMarker(friendAnchor, friendMarkerRef.current)

      hoverBox.material.opacity = 0.7 + Math.sin(elapsed * 6) * 0.25
      if (monthLight.userData.active) {
        monthLight.intensity = 5 + Math.sin(elapsed * 3) * 2
      } else {
        monthLight.intensity = 0
      }

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      renderer.domElement.removeEventListener('pointercancel', onPointerUp)
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave)
      controls.removeEventListener('start', onControlStart)
      controls.removeEventListener('end', onControlEnd)
      controls.dispose()
      apiRef.current = null
      disposeObject(scene)
      renderer.dispose()
      renderer.forceContextLoss()
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [hero, opponent, compact])

  const hoveredYear = hovered
    ? new Date(`${hovered.date}T00:00:00Z`).getUTCFullYear()
    : null

  return (
    <div
      className={`realm-root relative h-full w-full select-none overflow-hidden bg-[#070709] ${compact ? 'realm-compact' : ''
        } ${fullScreen ? '' : 'rounded-3xl border border-white/10'}`}
    >
      <div
        ref={containerRef}
        className="absolute inset-0 touch-none"
        style={{ touchAction: 'none' }}
      />

      {/* Projected hero marker */}
      <div
        ref={heroMarkerRef}
        className="pointer-events-none absolute left-0 top-0 z-[6] flex select-none flex-col items-center"
        style={{ willChange: 'transform', opacity: 0 }}
      >
        <div className="mb-2 flex aspect-square h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#00FF00] bg-[#0D0D12] shadow-[0_0_16px_rgba(0,255,0,0.45)]">
          {heroAvatarFailed ? (
            <span className="font-mono text-xs font-bold text-[#00FF00]">
              {hero.username.slice(0, 2).toUpperCase()}
            </span>
          ) : (
            <img
              src={
                hero.avatar_url ||
                `https://avatars.githubusercontent.com/${hero.username}?s=160`
              }
              alt=""
              draggable={false}
              onError={() => setHeroAvatarFailed(true)}
              className="block h-full w-full rounded-full object-cover object-center"
            />
          )}
        </div>
        <span className="font-['JetBrains_Mono'] text-xs font-semibold tracking-wide text-[#00FF00] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-sm">
          @{hero.username}
        </span>
      </div>

      {/* Projected friend marker */}
      {opponent && (
        <div
          ref={friendMarkerRef}
          className="pointer-events-none absolute left-0 top-0 z-[6] flex select-none flex-col items-center"
          style={{ willChange: 'transform', opacity: 0 }}
        >
          <div className="mb-2 flex aspect-square h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#00E5FF] bg-[#0D0D12] shadow-[0_0_16px_rgba(0,229,255,0.45)]">
            {friendAvatarFailed ? (
              <span className="font-mono text-xs font-bold text-[#00E5FF]">
                {opponent.username.slice(0, 2).toUpperCase()}
              </span>
            ) : (
              <img
                src={
                  opponent.avatar_url ||
                  `https://avatars.githubusercontent.com/${opponent.username}?s=160`
                }
                alt=""
                draggable={false}
                onError={() => setFriendAvatarFailed(true)}
                className="block h-full w-full rounded-full object-cover object-center"
              />
            )}
          </div>
          <span className="font-['JetBrains_Mono'] text-xs font-semibold tracking-wide text-[#00E5FF] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-sm">
            @{opponent.username}
          </span>
        </div>
      )}

      {failed && (
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
          <div>
            <div className="font-display text-lg font-extrabold text-white">
              2026 Quest Graph
            </div>
            <div className="mt-2 font-mono text-[10px] uppercase tracking-wider text-zinc-300">
              This viewport cannot open the realm. Try a newer browser.
            </div>
          </div>
        </div>
      )}

      {/* Top header */}
      <div
        data-hud="true"
        className="pointer-events-none absolute left-3 right-3 top-3 z-30 flex items-center justify-between sm:left-5 sm:right-5 sm:top-5"
      >
        <div className="flex min-w-0 items-center">
          <span className="pointer-events-auto truncate rounded-full border border-[#00FF00]/40 bg-black/55 px-2.5 py-1 font-mono text-[9px] font-bold text-[#00FF00] backdrop-blur">
            @{hero.username}
          </span>
          {opponent ? (
            <button
              type="button"
              onClick={() => setChallengerHero(null)}
              className="pointer-events-auto ml-2.5 flex cursor-pointer items-center rounded-full border border-cyan-400/50 bg-[#0D0D12]/90 px-3.5 py-1.5 font-['JetBrains_Mono'] text-xs font-semibold uppercase tracking-wider text-cyan-300 transition hover:border-cyan-300 hover:text-white"
            >
              <span className="truncate">VS @{opponent.username}</span>
              <span className="ml-2 text-sm leading-none">×</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setVsInputOpen((open) => !open)}
              aria-expanded={vsInputOpen}
              className="pointer-events-auto ml-2.5 cursor-pointer rounded-full border border-cyan-400/50 bg-[#0D0D12]/90 px-3.5 py-1.5 font-['JetBrains_Mono'] text-xs font-semibold uppercase tracking-wider text-cyan-300 transition hover:border-cyan-300 hover:text-white"
            >
              VS Friend
            </button>
          )}
        </div>
        <div className="flex items-center">
          {fullScreen && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close 3D realm"
              className="pointer-events-auto flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur hover:border-[#ff3898]"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Legend + totals, hidden while the VS popover is open */}
      {!vsInputOpen && (
        <div
          data-hud="true"
          className="pointer-events-none absolute right-3 top-16 z-10 flex flex-col items-end sm:right-5 sm:top-[4.5rem]"
        >
          <div className="mt-2 flex justify-end">
            <div className="flex items-center rounded-full border border-white/15 bg-black/55 px-3 py-1.5 backdrop-blur">
              <span className="mr-2 font-mono text-[8px] uppercase text-zinc-300">
                Less
              </span>
              {LEVEL_COLORS.map((color) => (
                <span
                  key={color}
                  className="mr-1 h-2.5 w-2.5 rounded-[2px] last:mr-0"
                  style={{ backgroundColor: color }}
                />
              ))}
              <span className="ml-2 font-mono text-[8px] uppercase text-zinc-300">
                More
              </span>
            </div>
          </div>
          <div className="mt-2 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 font-mono text-[9px] font-bold text-white backdrop-blur">
            {hero.commits_2026.toLocaleString()} contributions in 2026
          </div>
          {opponent && (
            <div className="mt-2 rounded-full border border-[#00E5FF]/40 bg-black/55 px-3 py-1.5 font-mono text-[9px] font-bold text-[#00E5FF] backdrop-blur">
              @{opponent.username}:{' '}
              {opponent.commits_2026.toLocaleString()}
            </div>
          )}
        </div>
      )}

      {/* VS friend popover */}
      {vsInputOpen && !opponent && (
        <div
          data-hud="true"
          className="pointer-events-auto absolute left-3 right-3 top-14 z-50 rounded-2xl border border-zinc-700/90 bg-[#0D0D12]/95 p-3 shadow-2xl sm:left-5 sm:right-auto sm:w-[380px]"
        >
          <div className="flex w-full items-center rounded-full border border-zinc-700/80 bg-[#14141B] py-1 pl-3.5 pr-1.5">
            <span className="mr-1 font-mono text-sm font-bold text-zinc-300">
              @
            </span>
            <input
              value={vsInput}
              onChange={(event) => setVsInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  void compareFriend()
                }
              }}
              placeholder="friend-handle"
              className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-zinc-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void compareFriend()}
              disabled={vsLoading || !vsInput.trim()}
              className="ml-2 shrink-0 rounded-full bg-[#00FF00] px-3.5 py-1.5 font-['JetBrains_Mono'] text-xs font-bold uppercase text-[#070709] hover:bg-[#66ff66] disabled:pointer-events-none disabled:opacity-50"
            >
              {vsLoading ? 'Forging…' : 'Compare'}
            </button>
          </div>

          {quickPicks.length > 0 && (
            <div className="flex flex-wrap items-center pt-2">
              {quickPicks.map((handle) => (
                <button
                  key={handle}
                  type="button"
                  onClick={() => setVsInput(handle)}
                  className="mr-1.5 mt-1 rounded-full border border-white/15 px-2 py-0.5 font-mono text-[8px] font-bold text-zinc-200 hover:border-[#00E5FF] hover:text-white"
                >
                  @{handle}
                </button>
              ))}
            </div>
          )}

          {vsError && (
            <div className="pt-2 font-mono text-[9px] font-bold leading-relaxed text-red-300">
              {vsError}
              {isRateLimitMessage(vsError) && <RateLimitWhy />}
            </div>
          )}
        </div>
      )}

      {/* Touch hint */}
      {isTouchDevice && showHint && !vsInputOpen && (
        <div
          data-hud="true"
          className="pointer-events-none absolute bottom-28 left-1/2 z-10 w-[92%] max-w-md -translate-x-1/2 text-center sm:bottom-24"
        >
          <div className="inline-block rounded-full border border-white/15 bg-black/55 px-3 py-1.5 font-mono text-[8px] uppercase leading-relaxed tracking-wider text-zinc-200 backdrop-blur">
            1 finger to orbit • 2 fingers to pinch &amp; pan • Tap any bar
          </div>
        </div>
      )}

      {/* Desktop hover tooltip */}
      {hovered && !inspected && (
        <div
          className="pointer-events-none absolute z-20 w-[180px] rounded-2xl border border-white/15 bg-black/80 p-3 shadow-2xl backdrop-blur-md"
          style={{
            left: Math.min(
              Math.max(hovered.x, 92),
              (containerRef.current?.clientWidth ?? 320) - 92
            ),
            top: Math.max(hovered.y - 14, 92),
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-wider text-zinc-300">
            <span>@{hovered.owner}</span>
            <span>{hoveredYear}</span>
          </div>
          <div className="mt-1 font-display text-lg font-extrabold leading-none text-white">
            {hovered.count === 0
              ? 'No commits'
              : `${hovered.count} ${hovered.count === 1 ? 'commit' : 'commits'}`}
          </div>
          <div className="mt-1 font-mono text-[9px] leading-relaxed text-zinc-200">
            {fullDate(hovered.date)}
          </div>
          <div className="mt-2 inline-block rounded-full bg-[#00FF00] px-2.5 py-1 font-mono text-[8px] font-black uppercase text-[#09090b]">
            {intensityLabel(hovered.level)}
          </div>
        </div>
      )}

      {/* Bottom HUD stack */}
      <div
        data-hud="true" className="absolute inset-x-0 bottom-0 z-10 px-3 pb-[env(safe-area-inset-bottom,16px)] sm:px-6">
        {inspected && (
          <div className="mx-auto mb-2 flex max-w-4xl items-center justify-between rounded-2xl border border-white/15 bg-black/80 px-3 py-2 backdrop-blur-md">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center">
                <span className="mr-2 font-display text-sm font-extrabold text-white">
                  {inspected.count === 0
                    ? 'No commits'
                    : `${inspected.count} ${inspected.count === 1 ? 'commit' : 'commits'}`}
                </span>
                <span className="rounded-full bg-[#00FF00] px-2 py-0.5 font-mono text-[8px] font-black uppercase text-[#09090b]">
                  {intensityLabel(inspected.level)}
                </span>
              </div>
              <div className="mt-0.5 truncate font-mono text-[9px] text-zinc-200">
                @{inspected.owner} • {fullDate(inspected.date)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setInspected(null)
                apiRef.current?.clear()
              }}
              aria-label="Dismiss day inspector"
              className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 text-white hover:border-[#ff3898]"
            >
              ✕
            </button>
          </div>
        )}

        {!compact && (
          <div className="mx-auto max-w-3xl rounded-2xl border border-white/15 bg-black/80 px-3 py-2.5 shadow-[0_16px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:px-5 sm:py-3.5">
            <div className="flex items-center justify-between">
              <div className="mr-2 min-w-0 flex-1 truncate font-mono text-[10px] font-bold uppercase text-white sm:text-xs">
                {dockTitle}
              </div>
              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  onClick={() => setChapter(null)}
                  className={`mr-2 rounded-full px-2.5 py-1 font-mono text-[9px] font-bold uppercase transition-all ${activeMonth === null
                    ? 'bg-[#00FF00] text-[#09090b] shadow-[0_0_16px_rgba(0,255,0,0.4)]'
                    : 'border border-white/20 text-zinc-200 hover:border-[#00FF00] hover:text-white'
                    }`}
                >
                  Full Year
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setChapter(
                      activeMonth === null ? 11 : Math.max(0, activeMonth - 1)
                    )
                  }
                  aria-label="Previous month"
                  className="mr-1 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 font-mono text-[10px] text-zinc-200 hover:border-[#00FF00] hover:text-white"
                >
                  ◀
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setChapter(
                      activeMonth === null ? 0 : Math.min(11, activeMonth + 1)
                    )
                  }
                  aria-label="Next month"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 font-mono text-[10px] text-zinc-200 hover:border-[#00FF00] hover:text-white"
                >
                  ▶
                </button>
              </div>
            </div>

            <div className="no-scrollbar mt-2.5 flex items-center overflow-x-auto px-1 py-1">
              {MONTHS_SHORT.map((month, index) => {
                const isActive = activeMonth === index
                const ratio = monthCommitVolumes[index] / maxMonthVolume
                return (
                  <button
                    key={month}
                    type="button"
                    onClick={() => setChapter(isActive ? null : index)}
                    className={`mr-1 flex shrink-0 flex-col items-center rounded-lg px-2.5 py-1 font-['JetBrains_Mono'] text-[11px] font-bold transition-all ${isActive
                        ? 'bg-[#00FF00] text-black shadow-[0_0_16px_rgba(0,255,0,0.4)]'
                        : 'text-zinc-300 hover:text-white'
                      }`}
                  >
                    {month}
                    <span
                      className="mt-1 h-0.5 rounded-full"
                      style={{
                        width: `${Math.max(10, ratio * 100)}%`,
                        backgroundColor: isActive ? '#09090b' : '#00FF00',
                        opacity: isActive ? 0.9 : 0.5,
                      }}
                    />
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {compact && (
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 font-mono text-[8px] font-bold uppercase text-zinc-300 backdrop-blur">
          drag to orbit
        </div>
      )}
    </div>
  )
}
