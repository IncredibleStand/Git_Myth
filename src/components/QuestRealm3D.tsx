import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { ContributionWeek, Hero } from '../types'

interface QuestRealm3DProps {
  hero: Hero
  friendHero?: Hero | null
  compact?: boolean
  fullScreen?: boolean
  onClose?: () => void
  onSwitchUser?: () => void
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

function hashString(text: string): number {
  let hash = 0
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 100000
  }
  return hash
}

function contributionDate(week: number, day: number): Date {
  const date = new Date(CONTRIBUTION_START)
  date.setUTCDate(date.getUTCDate() + week * 7 + day)
  return date
}

function fallbackWeeks(hero: Hero): ContributionWeek[] {
  if (hero.contribution_weeks && hero.contribution_weeks.length > 0) {
    return hero.contribution_weeks
  }
  const seed = hashString(hero.username)
  const bestIndex = Math.max(0, MONTHS_FULL.indexOf(hero.best_month ?? 'August'))
  const commits = Math.max(1, hero.commits_2026)
  const weeks: ContributionWeek[] = []

  for (let week = 0; week < 53; week += 1) {
    const days = []
    for (let day = 0; day < 7; day += 1) {
      const date = contributionDate(week, day).toISOString().slice(0, 10)
      if (!date.startsWith('2026')) {
        days.push({ date, count: 0, level: 0 })
        continue
      }
      const weekend = day === 0 || day === 6
      const distance = Math.abs(week - bestIndex * 4.33)
      const seasonal =
        0.55 + 0.45 * Math.max(0, Math.cos((distance / 52) * Math.PI * 2))
      const noise = 0.35 + (((week * 13 + day * 7 + seed) % 11) / 10)
      const count = Math.max(
        0,
        Math.round((commits / 180) * (weekend ? 0.35 : 1) * seasonal * noise)
      )
      const level =
        count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 11 ? 3 : 4
      days.push({ date, count, level })
    }
    weeks.push(days)
  }
  return weeks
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
  hero,
  friendHero = null,
  compact = false,
  fullScreen = false,
  onClose,
  onSwitchUser,
}: QuestRealm3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<{
    select: (month: number | null) => void
    clear: () => void
  } | null>(null)
  const [activeMonth, setActiveMonth] = useState<number | null>(null)
  const [hovered, setHovered] = useState<HoverInfo | null>(null)
  const [inspected, setInspected] = useState<HoverInfo | null>(null)
  const [showHint, setShowHint] = useState(true)
  const [failed, setFailed] = useState(false)

  const isTouchDevice =
    typeof window !== 'undefined' &&
    window.matchMedia('(pointer: coarse)').matches

  const heroWeeks = fallbackWeeks(hero)
  const friendWeeks = friendHero ? fallbackWeeks(friendHero) : null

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
    const friendOffsetZ = friendHero ? -10.5 : 0

    const buildGraph = (
      weeks: ContributionWeek[],
      offsetZ: number,
      friend: boolean
    ) => {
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

      weeks.forEach((week, weekIndex) => {
        week.forEach((day, dayIndex) => {
          const index = weekIndex * 7 + dayIndex
          const height =
            day.level === 0 ? 0.18 : 0.35 + (day.count / maxCount) * 3.85
          heights.push(height)
          position.set(weekIndex - centerX, height / 2, dayIndex - 3 + offsetZ)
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

      const nameplate = makeTextSprite(
        `@${friend && friendHero ? friendHero.username : hero.username}`,
        friend ? '#00E5FF' : '#00FF00',
        friend ? 4.4 : 4.8
      )
      nameplate.position.set(-centerX + 4, 5.3, offsetZ)
      scene.add(nameplate)

      return { mesh, baseColors, heights, offsetZ }
    }

    const heroGraph = buildGraph(heroWeeks, 0, false)
    const friendGraph = friendHero
      ? buildGraph(friendWeeks ?? fallbackWeeks(friendHero), friendOffsetZ, true)
      : null

    const graphLight = new THREE.PointLight('#00FF00', 2.2, 45)
    graphLight.position.set(0, 6, friendHero ? -5 : 0)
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
    const overviewLook = new THREE.Vector3(0, 1.6, friendHero ? -5 : 0)
    const baseRadius = friendHero ? 54 : 44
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
      const look = new THREE.Vector3(xCenter, 1.6, friendHero ? -5 : 0)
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
      const subject = isFriend && friendHero ? friendHero : hero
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

    const clock = new THREE.Clock()
    let frame = 0
    const animate = () => {
      frame = requestAnimationFrame(animate)
      const elapsed = clock.getElapsedTime()
      const now = performance.now()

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
  }, [hero, friendHero, compact])

  const hoveredYear = hovered
    ? new Date(`${hovered.date}T00:00:00Z`).getUTCFullYear()
    : null

  return (
    <div
      className={`relative h-full w-full select-none overflow-hidden bg-[#070709] ${
        fullScreen ? '' : 'rounded-3xl border border-white/10'
      }`}
    >
      <div
        ref={containerRef}
        className="absolute inset-0 touch-none"
        style={{ touchAction: 'none' }}
      />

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

      {/* Top bar */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 pt-4">
        <div className="flex min-w-0 items-center">
          <span className="mr-2 truncate rounded-full border border-[#00FF00]/40 bg-black/55 px-2.5 py-1 font-mono text-[9px] font-bold text-[#00FF00] backdrop-blur">
            @{hero.username}
          </span>
          {onSwitchUser && (
            <button
              type="button"
              onClick={onSwitchUser}
              className="mr-2 rounded-full border border-white/20 bg-black/55 px-2.5 py-1 font-mono text-[8px] font-bold uppercase text-zinc-200 backdrop-blur hover:border-[#00FF00] hover:text-white"
            >
              Switch user
            </button>
          )}
          {friendHero && (
            <span className="hidden truncate rounded-full border border-[#00E5FF]/40 bg-black/55 px-2.5 py-1 font-mono text-[9px] font-bold text-[#00E5FF] backdrop-blur min-[420px]:inline">
              vs @{friendHero.username}
            </span>
          )}
        </div>
        <div className="flex items-center">
          <div className="mr-2 hidden items-center rounded-full border border-white/15 bg-black/55 px-3 py-1.5 backdrop-blur min-[400px]:flex">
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
          {fullScreen && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close 3D realm"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur hover:border-[#ff3898]"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Totals */}
      <div className="pointer-events-none absolute right-4 top-16 z-10 text-right">
        <div className="inline-block rounded-full border border-white/15 bg-black/55 px-3 py-1.5 font-mono text-[9px] font-bold text-white backdrop-blur">
          {hero.commits_2026.toLocaleString()} contributions in 2026
        </div>
        {friendHero && (
          <div className="mt-2 inline-block rounded-full border border-[#00E5FF]/40 bg-black/55 px-3 py-1.5 font-mono text-[9px] font-bold text-[#00E5FF] backdrop-blur">
            @{friendHero.username}:{' '}
            {friendHero.commits_2026.toLocaleString()}
          </div>
        )}
      </div>

      {/* Touch hint */}
      {isTouchDevice && showHint && (
        <div className="pointer-events-none absolute left-1/2 top-28 z-10 w-[92%] max-w-md -translate-x-1/2 text-center">
          <div className="inline-block rounded-full border border-white/15 bg-black/55 px-3 py-1.5 font-mono text-[8px] uppercase leading-relaxed tracking-wider text-zinc-200 backdrop-blur transition-opacity duration-500">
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
      <div className="absolute inset-x-0 bottom-0 z-10 px-3 pb-[env(safe-area-inset-bottom,16px)] sm:px-6">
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
                  className={`mr-2 rounded-full px-2.5 py-1 font-mono text-[9px] font-bold uppercase transition-all ${
                    activeMonth === null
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

            <div className="no-scrollbar mt-2.5 flex items-center justify-between overflow-x-auto">
              {MONTHS_SHORT.map((month, index) => {
                const isActive = activeMonth === index
                const ratio = monthCommitVolumes[index] / maxMonthVolume
                return (
                  <button
                    key={month}
                    type="button"
                    onClick={() => setChapter(isActive ? null : index)}
                    className={`mr-1 flex min-w-[38px] flex-col items-center rounded-lg py-1.5 font-['JetBrains_Mono'] text-[11px] font-bold transition-all last:mr-0 sm:min-w-[46px] ${
                      isActive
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
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 hidden rounded-full border border-white/15 bg-black/55 px-3 py-1.5 font-mono text-[8px] font-bold uppercase text-zinc-300 backdrop-blur sm:block">
          drag to orbit
        </div>
      )}
    </div>
  )
}
