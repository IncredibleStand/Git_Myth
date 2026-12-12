import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import type { ContributionWeek, Hero } from '../types'

interface QuestRealm3DProps {
  hero: Hero
  friendHero?: Hero | null
  compact?: boolean
  fullScreen?: boolean
  onClose?: () => void
  onQuestAccepted?: () => void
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
  for (let week = start; week <= end; week += 1) {
    for (const day of weeks[week] ?? []) {
      if (!day.date.startsWith('2026')) continue
      commits += day.count
      peak = Math.max(peak, day.count)
    }
  }
  return { commits, peak }
}

function longestStreakCell(weeks: ContributionWeek[]): {
  startIndex: number
  length: number
} {
  let bestStart = 0
  let bestLength = 0
  let currentStart = 0
  let currentLength = 0
  let index = 0
  for (const week of weeks) {
    for (const day of week) {
      if (day.count > 0) {
        if (currentLength === 0) currentStart = index
        currentLength += 1
        if (currentLength > bestLength) {
          bestLength = currentLength
          bestStart = currentStart
        }
      } else {
        currentLength = 0
      }
      index += 1
    }
  }
  return { startIndex: bestStart, length: bestLength }
}

function pillarColor(level: number, friend = false): THREE.Color {
  if (friend) {
    if (level === 0) return new THREE.Color('#0d1518')
    if (level <= 2) return new THREE.Color('#00a7bb')
    return new THREE.Color('#00E5FF')
  }
  if (level === 0) return new THREE.Color('#121614')
  if (level === 1) return new THREE.Color('#00cc44')
  if (level <= 3) return new THREE.Color('#00FF00')
  return new THREE.Color('#00E5FF')
}

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    const material = mesh.material as
      | THREE.Material
      | THREE.Material[]
      | undefined
    if (Array.isArray(material)) {
      material.forEach((entry) => entry.dispose())
    } else {
      material?.dispose()
    }
  })
}

export function QuestRealm3D({
  hero,
  friendHero = null,
  compact = false,
  fullScreen = false,
  onClose,
  onQuestAccepted,
}: QuestRealm3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<{
    select: (index: number) => void
    ignite: () => void
  } | null>(null)
  const questCallbackRef = useRef(onQuestAccepted)
  const [activeIndex, setActiveIndex] = useState(0)
  const [ignited, setIgnited] = useState(Boolean(hero.quest_accepted))
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    questCallbackRef.current = onQuestAccepted
  }, [onQuestAccepted])

  useEffect(() => {
    setIgnited(Boolean(hero.quest_accepted))
    setActiveIndex(0)
  }, [hero.username, hero.quest_accepted])

  const heroWeeks = fallbackWeeks(hero)
  const friendWeeks = friendHero ? fallbackWeeks(friendHero) : null

  const setChapter = useCallback((index: number) => {
    const next = Math.max(0, Math.min(12, index))
    setActiveIndex(next)
    apiRef.current?.select(next)
  }, [])

  const chapter =
    activeIndex >= 12
      ? {
          label: 'FINAL CHAPTER • 2027 HORIZON PORTAL',
          title: ignited ? 'OATH SEALED' : 'IGNITE THE 2027 QUEST',
          detail: `@${hero.username} • ${ignited ? 'ON QUEST' : 'AWAITING YOUR OATH'}`,
        }
      : (() => {
          const stats = monthStats(heroWeeks, activeIndex)
          const friendStats = friendWeeks
            ? monthStats(friendWeeks, activeIndex)
            : null
          return {
            label: `CHAPTER ${String(activeIndex + 1).padStart(2, '0')} • ${MONTHS_SHORT[activeIndex]}`,
            title: `${MONTHS_FULL[activeIndex]} 2026`,
            detail: `${stats.commits.toLocaleString()} COMMITS SHIPPED • PEAK DAY: ${stats.peak}${friendStats ? ` • @${friendHero?.username}: ${friendStats.commits.toLocaleString()} COMMITS` : ''}`,
          }
        })()

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      })
    } catch {
      setFailed(true)
      return
    }

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#070709')
    scene.fog = new THREE.FogExp2('#070709', 0.022)

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 400)
    camera.position.set(20, 14, 24)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.5 : 2))
    renderer.setClearColor('#070709', 1)
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    const glowCanvas = document.createElement('canvas')
    glowCanvas.width = 64
    glowCanvas.height = 64
    const glowCtx = glowCanvas.getContext('2d')
    if (glowCtx) {
      const gradient = glowCtx.createRadialGradient(32, 32, 0, 32, 32, 32)
      gradient.addColorStop(0, 'rgba(255,255,255,1)')
      gradient.addColorStop(0.35, 'rgba(255,255,255,0.7)')
      gradient.addColorStop(1, 'rgba(255,255,255,0)')
      glowCtx.fillStyle = gradient
      glowCtx.fillRect(0, 0, 64, 64)
    }
    const glowTexture = new THREE.CanvasTexture(glowCanvas)
    glowTexture.needsUpdate = true

    // Starfield
    const starCount = compact ? 700 : 1400
    const starPositions = new Float32Array(starCount * 3)
    for (let index = 0; index < starCount; index += 1) {
      const radius = 24 + Math.random() * 80
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      starPositions[index * 3] = radius * Math.sin(phi) * Math.cos(theta)
      starPositions[index * 3 + 1] = radius * Math.cos(phi) * 0.5 + 10
      starPositions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
    }
    const starGeometry = new THREE.BufferGeometry()
    starGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(starPositions, 3)
    )
    const starMaterial = new THREE.PointsMaterial({
      size: compact ? 0.3 : 0.38,
      map: glowTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: '#b9c6d8',
      opacity: 0.7,
    })
    const stars = new THREE.Points(starGeometry, starMaterial)
    scene.add(stars)

    scene.add(new THREE.AmbientLight('#66707d', 1.1))
    const keyLight = new THREE.DirectionalLight('#ffffff', 1.4)
    keyLight.position.set(8, 16, 12)
    scene.add(keyLight)

    const maxCount = Math.max(
      1,
      ...heroWeeks.flat().map((day) => day.count),
      ...(friendWeeks ? friendWeeks.flat().map((day) => day.count) : [])
    )

    const weekStep = 0.6
    const zFor = (week: number) =>
      (week - (heroWeeks.length - 1) / 2) * weekStep
    const terrainHeight = 5

    const buildTerrain = (
      weeks: ContributionWeek[],
      offsetX: number,
      friend: boolean
    ) => {
      const group = new THREE.Group()
      group.position.x = offsetX
      scene.add(group)

      const geometry = new THREE.CylinderGeometry(0.17, 0.21, 1, 6)
      const material = new THREE.MeshStandardMaterial({
        roughness: 0.35,
        metalness: 0.35,
      })
      const mesh = new THREE.InstancedMesh(
        geometry,
        material,
        weeks.length * 7
      )
      const matrix = new THREE.Matrix4()
      const baseColors: THREE.Color[] = []
      const tops: THREE.Vector3[] = []
      const position = new THREE.Vector3()
      const scale = new THREE.Vector3()

      weeks.forEach((week, weekIndex) => {
        week.forEach((day, dayIndex) => {
          const progress = weekIndex / Math.max(1, weeks.length - 1)
          const x =
            (dayIndex - 3) * 0.55 +
            Math.sin(progress * Math.PI * 1.5) * 6
          const z = zFor(weekIndex)
          const yBase = progress * terrainHeight
          const normalized = day.count / maxCount
          const height =
            day.level === 0 ? 0.25 : 0.35 + normalized * 3.2
          position.set(x, yBase + height / 2, z)
          scale.set(1, height, 1)
          matrix.compose(position, new THREE.Quaternion(), scale)
          const instance = weekIndex * 7 + dayIndex
          mesh.setMatrixAt(instance, matrix)
          const color = pillarColor(day.level, friend)
          baseColors.push(color)
          mesh.setColorAt(instance, color)
          tops.push(new THREE.Vector3(x, yBase + height + 0.1, z))
        })
      })
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      group.add(mesh)

      // Wayfinder ribbon through each week's peak
      const peakPoints: THREE.Vector3[] = []
      weeks.forEach((week, weekIndex) => {
        let best = week[0]
        week.forEach((day) => {
          if (day.count > best.count) best = day
        })
        const progress = weekIndex / Math.max(1, weeks.length - 1)
        const x = (week.indexOf(best) - 3) * 0.55 + Math.sin(progress * Math.PI * 1.5) * 6
        peakPoints.push(
          new THREE.Vector3(x, progress * terrainHeight + 0.5 + best.level * 0.35, zFor(weekIndex))
        )
      })
      const ribbonCurve = new THREE.CatmullRomCurve3(peakPoints)
      const ribbonGeometry = new THREE.TubeGeometry(ribbonCurve, 180, 0.045, 6, false)
      const ribbonMaterial = new THREE.MeshBasicMaterial({
        color: friend ? '#00E5FF' : '#00FF00',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      group.add(new THREE.Mesh(ribbonGeometry, ribbonMaterial))

      // Longest streak bridge
      const streak = longestStreakCell(weeks)
      if (streak.length > 2) {
        const points: THREE.Vector3[] = []
        for (let step = 0; step < streak.length; step += 4) {
          const cellIndex = streak.startIndex + step
          const point = tops[cellIndex]
          if (point) points.push(new THREE.Vector3(point.x, point.y + 0.35, point.z))
        }
        if (points.length > 1) {
          const streakCurve = new THREE.CatmullRomCurve3(points)
          const streakGeometry = new THREE.TubeGeometry(streakCurve, 80, 0.06, 6, false)
          const streakMaterial = new THREE.MeshBasicMaterial({
            color: '#00E5FF',
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
          group.add(new THREE.Mesh(streakGeometry, streakMaterial))
          const streakLight = new THREE.PointLight('#00E5FF', 3, 12, 2)
          streakLight.position.copy(points[Math.floor(points.length / 2)])
          group.add(streakLight)
        }
      }

      // Monthly diamond beacons
      const beaconGeometry = new THREE.OctahedronGeometry(0.16, 0)
      const beaconMaterial = new THREE.MeshBasicMaterial({
        color: friend ? '#00E5FF' : '#00FF00',
        transparent: true,
        opacity: 0.8,
      })
      const beacons = new THREE.InstancedMesh(beaconGeometry, beaconMaterial, 12)
      for (let month = 0; month < 12; month += 1) {
        const [start, end] = monthRange(weeks, month)
        let peakIndex = start * 7
        let peakCount = -1
        for (let week = start; week <= end; week += 1) {
          for (let day = 0; day < 7; day += 1) {
            const count = weeks[week]?.[day]?.count ?? 0
            if (count > peakCount) {
              peakCount = count
              peakIndex = week * 7 + day
            }
          }
        }
        const top = tops[peakIndex] ?? new THREE.Vector3(0, 0, 0)
        matrix.makeTranslation(top.x, top.y + 1.1, top.z)
        beacons.setMatrixAt(month, matrix)
      }
      beacons.instanceMatrix.needsUpdate = true
      group.add(beacons)

      return { group, mesh, baseColors, tops }
    }

    const heroTerrain = buildTerrain(
      heroWeeks,
      friendHero ? -9.5 : 0,
      false
    )
    const friendTerrain = friendHero
      ? buildTerrain(friendWeeks ?? fallbackWeeks(friendHero), 9.5, true)
      : null

    // Horizon portal
    const portalZ = zFor(heroWeeks.length - 1) + 4
    const portal = new THREE.Group()
    portal.position.set(0, terrainHeight + 2.4, portalZ)
    scene.add(portal)

    const portalRings: THREE.Mesh[] = []
    for (let index = 0; index < 3; index += 1) {
      const ringGeometry = new THREE.TorusGeometry(1.15 + index * 0.42, 0.03, 8, 96)
      const ringMaterial = new THREE.MeshBasicMaterial({
        color: index === 1 ? '#00E5FF' : '#00FF00',
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      const ring = new THREE.Mesh(ringGeometry, ringMaterial)
      ring.rotation.x = Math.PI / 2 + index * 0.35
      portal.add(ring)
      portalRings.push(ring)
    }
    const crystalGeometry = new THREE.OctahedronGeometry(0.55, 0)
    const crystalMaterial = new THREE.MeshBasicMaterial({
      color: '#00FF00',
      transparent: true,
      opacity: 0.9,
    })
    const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial)
    portal.add(crystal)
    const portalGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture,
        color: '#00FF00',
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    portalGlow.scale.setScalar(5)
    portal.add(portalGlow)
    const portalLight = new THREE.PointLight('#00FF00', 8, 30, 2)
    portal.add(portalLight)

    // Highlight ring
    const highlightGeometry = new THREE.TorusGeometry(1.1, 0.04, 8, 96)
    const highlightMaterial = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const highlightRing = new THREE.Mesh(highlightGeometry, highlightMaterial)
    highlightRing.rotation.x = Math.PI / 2
    highlightRing.visible = false
    scene.add(highlightRing)

    const cameraState = {
      theta: 0.55,
      phi: 1.02,
      radius: friendHero ? 36 : compact ? 26 : 24,
      targetTheta: 0.55,
      targetPhi: 1.02,
      targetRadius: friendHero ? 36 : compact ? 26 : 24,
      look: new THREE.Vector3(0, 2.5, 0),
      targetLook: new THREE.Vector3(0, 2.5, 0),
    }

    const applyHighlight = (month: number | null) => {
      const [start, end] = month === null ? [0, -1] : monthRange(heroWeeks, month)
      heroTerrain.baseColors.forEach((color, index) => {
        const week = Math.floor(index / 7)
        const active = month !== null && week >= start && week <= end
        heroTerrain.mesh.setColorAt(index, active ? new THREE.Color('#ffffff') : color)
      })
      if (heroTerrain.mesh.instanceColor) {
        heroTerrain.mesh.instanceColor.needsUpdate = true
      }
    }

    const selectMonth = (index: number) => {
      if (index >= 12) {
        cameraState.targetLook.set(0, terrainHeight + 2, portalZ)
        cameraState.targetRadius = 12
        cameraState.targetTheta = 0.5
        cameraState.targetPhi = 1.05
        applyHighlight(null)
        highlightRing.visible = false
        return
      }
      const [start, end] = monthRange(heroWeeks, index)
      let peak = { count: -1, top: new THREE.Vector3() }
      for (let week = start; week <= end; week += 1) {
        for (let day = 0; day < 7; day += 1) {
          const count = heroWeeks[week]?.[day]?.count ?? 0
          if (count > peak.count) {
            peak = { count, top: heroTerrain.tops[week * 7 + day] ?? new THREE.Vector3() }
          }
        }
      }
      cameraState.targetLook.copy(peak.top)
      cameraState.targetRadius = 9
      cameraState.targetTheta = Math.atan2(peak.top.z, peak.top.x) + 0.8
      cameraState.targetPhi = 1.0
      applyHighlight(index)
      highlightRing.position.copy(peak.top)
      highlightRing.position.y += 0.3
      highlightRing.visible = true
    }

    // Pointer orbit + pinch zoom
    const pointers = new Map<number, { x: number; y: number }>()
    let dragging = false
    let moved = 0
    let lastX = 0
    let lastY = 0
    let pinchDistance = 0
    let lastInteraction = performance.now()
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()

    const onPointerDown = (event: PointerEvent) => {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      renderer.domElement.setPointerCapture(event.pointerId)
      if (pointers.size === 1) {
        dragging = true
        moved = 0
        lastX = event.clientX
        lastY = event.clientY
      } else if (pointers.size === 2) {
        const values = Array.from(pointers.values())
        pinchDistance = Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y)
        dragging = false
      }
      lastInteraction = performance.now()
    }

    const onPointerMove = (event: PointerEvent) => {
      if (pointers.has(event.pointerId)) {
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      }
      if (pointers.size === 2) {
        const values = Array.from(pointers.values())
        const distance = Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y)
        cameraState.targetRadius = Math.max(
          6,
          Math.min(48, cameraState.targetRadius - (distance - pinchDistance) * 0.05)
        )
        pinchDistance = distance
        lastInteraction = performance.now()
        return
      }
      if (!dragging) return
      const dx = event.clientX - lastX
      const dy = event.clientY - lastY
      lastX = event.clientX
      lastY = event.clientY
      moved += Math.abs(dx) + Math.abs(dy)
      cameraState.targetTheta -= dx * 0.006
      cameraState.targetPhi = Math.max(
        0.16,
        Math.min(Math.PI - 0.16, cameraState.targetPhi - dy * 0.005)
      )
      lastInteraction = performance.now()
    }

    const onPointerUp = (event: PointerEvent) => {
      pointers.delete(event.pointerId)
      renderer.domElement.releasePointerCapture?.(event.pointerId)
      if (pointers.size > 0) return
      dragging = false
      if (moved > 8) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const targets: THREE.Object3D[] = friendTerrain
        ? [heroTerrain.mesh, friendTerrain.mesh]
        : [heroTerrain.mesh]
      const hits = raycaster.intersectObjects(targets, false)
      if (hits.length === 0) return
      const instance = hits[0].instanceId ?? 0
      const month = Math.min(11, Math.floor((Math.floor(instance / 7) / heroWeeks.length) * 12))
      setActiveIndex(month)
      selectMonth(month)
    }

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      cameraState.targetRadius = Math.max(
        6,
        Math.min(48, cameraState.targetRadius + event.deltaY * 0.012)
      )
      lastInteraction = performance.now()
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('pointercancel', onPointerUp)
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false })

    // Ignition shockwave
    let shockwave: THREE.Mesh | null = null
    let shockStarted = 0
    const ignite = async () => {
      if (shockwave) return
      const shockGeometry = new THREE.RingGeometry(0.3, 0.45, 96)
      const shockMaterial = new THREE.MeshBasicMaterial({
        color: '#00FF00',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      shockwave = new THREE.Mesh(shockGeometry, shockMaterial)
      shockwave.rotation.x = -Math.PI / 2
      shockwave.position.set(0, 1.2, portalZ)
      scene.add(shockwave)
      shockStarted = performance.now()
      try {
        const res = await fetch('/api/quest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: hero.username }),
        })
        if (res.ok) {
          setIgnited(true)
          questCallbackRef.current?.()
        }
      } catch {
        // Keep the visual celebration even if the pledge cannot be saved.
      }
    }

    apiRef.current = { select: selectMonth, ignite: () => void ignite() }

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

      stars.rotation.y = elapsed * 0.006
      portalRings.forEach((ring, index) => {
        ring.rotation.z = elapsed * (0.25 + index * 0.08)
        ring.rotation.y = elapsed * 0.15 + index * 0.6
      })
      crystal.rotation.y = elapsed * 0.8
      crystal.position.y = Math.sin(elapsed * 1.8) * 0.18
      portalGlow.scale.setScalar(4.6 + Math.sin(elapsed * 2.1) * 0.5)
      highlightRing.scale.setScalar(1 + Math.sin(elapsed * 4) * 0.12)

      if (shockwave) {
        const age = (now - shockStarted) / 1600
        const progress = Math.min(1, age)
        shockwave.position.z = portalZ - progress * (portalZ - zFor(0))
        shockwave.scale.setScalar(1 + progress * 10)
        const material = shockwave.material as THREE.MeshBasicMaterial
        material.opacity = Math.max(0, 0.9 * (1 - progress))
        if (progress >= 1) {
          scene.remove(shockwave)
          shockwave.geometry.dispose()
          material.dispose()
          shockwave = null
        }
      }

      if (!dragging && pointers.size === 0 && now - lastInteraction > 2400) {
        cameraState.targetTheta += 0.001
      }
      cameraState.theta += (cameraState.targetTheta - cameraState.theta) * 0.075
      cameraState.phi += (cameraState.targetPhi - cameraState.phi) * 0.075
      cameraState.radius +=
        (cameraState.targetRadius - cameraState.radius) * 0.075
      cameraState.look.lerp(cameraState.targetLook, 0.075)
      camera.position.set(
        cameraState.look.x +
          cameraState.radius *
            Math.sin(cameraState.phi) *
            Math.cos(cameraState.theta),
        cameraState.look.y + cameraState.radius * Math.cos(cameraState.phi),
        cameraState.look.z +
          cameraState.radius *
            Math.sin(cameraState.phi) *
            Math.sin(cameraState.theta)
      )
      camera.lookAt(cameraState.look)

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
      renderer.domElement.removeEventListener('wheel', onWheel)
      apiRef.current = null
      glowTexture.dispose()
      disposeObject(scene)
      renderer.dispose()
      renderer.forceContextLoss()
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [hero, friendHero, compact])

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#070709] ${
        fullScreen ? '' : 'rounded-3xl border border-white/10'
      }`}
    >
      <div ref={containerRef} className="absolute inset-0" />

      {failed && (
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
          <div>
            <div className="font-display text-lg font-extrabold text-white">
              2026 Quest Realm
            </div>
            <div className="mt-2 font-mono text-[10px] uppercase tracking-wider text-zinc-300">
              The constellation is resting. Try a newer viewport.
            </div>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-3 sm:p-4">
        <div className="pointer-events-auto">
          <div className="font-mono text-[8px] font-bold uppercase tracking-[0.28em] text-[#00FF00]">
            2026 Quest Realm
          </div>
          <div className="mt-1 flex flex-wrap items-center">
            <span className="mr-2 rounded-full border border-[#00FF00]/40 bg-black/50 px-2.5 py-1 font-mono text-[9px] font-bold text-[#00FF00] backdrop-blur">
              @{hero.username}
            </span>
            {friendHero && (
              <span className="rounded-full border border-[#00E5FF]/40 bg-black/50 px-2.5 py-1 font-mono text-[9px] font-bold text-[#00E5FF] backdrop-blur">
                vs @{friendHero.username}
              </span>
            )}
          </div>
        </div>
        {fullScreen && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 3D realm"
            className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur hover:border-[#ff3898]"
          >
            ✕
          </button>
        )}
      </div>

      <div
        className={`pointer-events-none absolute left-3 z-10 max-w-[80%] ${
          compact ? 'bottom-3' : 'bottom-28 sm:bottom-32'
        }`}
      >
        <div className="rounded-2xl border border-white/15 bg-black/60 p-3 shadow-[0_16px_50px_rgba(0,0,0,0.55)] backdrop-blur-md">
          <div className="font-mono text-[8px] font-bold uppercase tracking-[0.22em] text-[#00FF00]">
            {chapter.label}
          </div>
          <div className="mt-1 font-display text-sm font-extrabold leading-tight text-white">
            {chapter.title}
          </div>
          <div className="mt-1 font-mono text-[9px] uppercase leading-relaxed text-zinc-300">
            {chapter.detail}
          </div>
        </div>
      </div>

      {!compact && activeIndex >= 12 && (
        <div className="absolute bottom-28 right-3 z-10 sm:bottom-32 sm:right-4">
          <button
            type="button"
            onClick={() => apiRef.current?.ignite()}
            disabled={ignited}
            className={`rounded-full px-5 py-2.5 font-mono text-[10px] font-bold uppercase transition-transform hover:scale-[1.03] ${
              ignited
                ? 'border border-[#00FF00]/40 bg-[#00FF00]/10 text-[#00FF00]'
                : 'bg-[#00FF00] text-[#09090b]'
            }`}
          >
            {ignited ? '2027 Quest Accepted ✓' : 'Ignite 2027 Quest'}
          </button>
        </div>
      )}

      {!compact && (
        <div className="absolute inset-x-0 bottom-0 z-10 px-3 pb-3 sm:px-5 sm:pb-4">
          <div className="mx-auto max-w-4xl rounded-3xl border border-white/15 bg-black/60 p-3 backdrop-blur-md sm:p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between">
              <button
                type="button"
                onClick={() => setChapter(0)}
                className="mb-1 mr-2 rounded-full border border-white/20 px-3 py-1 font-mono text-[9px] font-bold uppercase text-zinc-200 hover:border-[#00FF00] hover:text-white"
              >
                Overview
              </button>
              <div className="mb-1 flex items-center">
                <button
                  type="button"
                  onClick={() => setChapter(activeIndex - 1)}
                  className="mr-2 rounded-full border border-white/20 px-3 py-1 font-mono text-[9px] font-bold uppercase text-zinc-200 hover:border-[#00FF00] hover:text-white"
                >
                  ◀ Prev
                </button>
                <button
                  type="button"
                  onClick={() => setChapter(activeIndex + 1)}
                  className="rounded-full border border-white/20 px-3 py-1 font-mono text-[9px] font-bold uppercase text-zinc-200 hover:border-[#00FF00] hover:text-white"
                >
                  Next ▶
                </button>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              value={activeIndex}
              onChange={(event) => setChapter(Number(event.target.value))}
              aria-label="2026 quest journey"
              className="w-full accent-[#00FF00]"
            />
            <div className="mt-1 flex items-center justify-between font-mono text-[8px] uppercase tracking-wider text-zinc-300">
              <span>JAN</span>
              <span className="hidden sm:inline">
                {MONTHS_SHORT.join(' • ')}
              </span>
              <span>DEC • 2027</span>
            </div>
          </div>
        </div>
      )}

      {compact && (
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 font-mono text-[8px] font-bold uppercase text-zinc-300 backdrop-blur">
          drag to orbit
        </div>
      )}
    </div>
  )
}
