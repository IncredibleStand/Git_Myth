export type TrackMode = 'lofi' | 'techno' | 'acoustic' | 'muted'
export type SfxName =
  | 'clash'
  | 'slash'
  | 'hit'
  | 'whoosh'
  | 'victory'
  | 'boop'
  | 'taunt'

class SoundtrackEngine {
  private ctx: AudioContext | null = null
  private timer: number | null = null
  private step = 0
  private mode: TrackMode = 'muted'
  private muted = false
  private technoBus: {
    input: BiquadFilterNode
    compressor: DynamicsCompressorNode
    master: GainNode
  } | null = null

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private getTechnoBus(ctx: AudioContext) {
    if (!this.technoBus) {
      const shelf = ctx.createBiquadFilter()
      shelf.type = 'lowshelf'
      shelf.frequency.value = 120
      shelf.gain.value = 8

      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = -14
      compressor.knee.value = 12
      compressor.ratio.value = 4
      compressor.attack.value = 0.005
      compressor.release.value = 0.15

      const master = ctx.createGain()
      master.gain.value = 0.9

      shelf.connect(compressor)
      compressor.connect(master)
      master.connect(ctx.destination)
      this.technoBus = { input: shelf, compressor, master }
    }
    return this.technoBus
  }

  public getMode(): TrackMode {
    return this.mode
  }

  public isMuted(): boolean {
    return this.muted
  }

  public setMuted(muted: boolean) {
    this.muted = muted
    if (muted) this.stop()
  }

  public toggleMuted(): boolean {
    this.setMuted(!this.muted)
    return this.muted
  }

  public start(mode: TrackMode) {
    this.stop()
    this.mode = mode
    if (mode === 'muted' || this.muted) return

    const ctx = this.ensureContext()
    if (!ctx) return

    this.step = 0
    if (mode === 'lofi') {
      // 82 BPM -> gentle quarter-bar / 8th-note Rhodes pulse (~731ms per chord step)
      const intervalMs = Math.round((60 / 82) * 1000)
      this.playLofiStep(ctx)
      this.timer = window.setInterval(() => this.playLofiStep(ctx), intervalMs)
    } else if (mode === 'techno') {
      // 130 BPM -> 16th note pulse (~115ms)
      const intervalMs = Math.round((60 / 130 / 4) * 1000)
      this.playTechnoStep(ctx)
      this.timer = window.setInterval(() => this.playTechnoStep(ctx), intervalMs)
    } else {
      // 96 BPM -> 8th note fingerpick (~312ms)
      const intervalMs = Math.round((60 / 96 / 2) * 1000)
      this.playAcousticStep(ctx)
      this.timer = window.setInterval(() => this.playAcousticStep(ctx), intervalMs)
    }
  }

  public stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer)
      this.timer = null
    }
    this.mode = 'muted'
  }

  public playSfx(name: SfxName) {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return
    switch (name) {
      case 'clash':
        this.playClash(ctx)
        return
      case 'slash':
        this.playSlash(ctx)
        return
      case 'hit':
        this.playHit(ctx)
        return
      case 'whoosh':
        this.playWhoosh(ctx)
        return
      case 'victory':
        this.playVictory(ctx)
        return
      case 'boop':
        this.playBoop(ctx)
        return
      case 'taunt':
        this.playTaunt(ctx)
        return
    }
  }

  public fanfare() {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const notes = [392, 523.25, 659.25, 783.99, 1046.5, 1318.5]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const filter = ctx.createBiquadFilter()
      const at = now + i * 0.09

      osc.type = i % 2 === 0 ? 'triangle' : 'square'
      osc.frequency.setValueAtTime(freq, at)
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(2400, at)
      filter.frequency.exponentialRampToValueAtTime(900, at + 0.4)

      gain.gain.setValueAtTime(0.001, at)
      gain.gain.linearRampToValueAtTime(0.075, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.5)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      osc.start(at)
      osc.stop(at + 0.52)
    })

    // Final shimmering chord.
    ;[523.25, 783.99, 1046.5, 1567.98].forEach((freq) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const at = now + 0.62
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, at)
      gain.gain.setValueAtTime(0.001, at)
      gain.gain.linearRampToValueAtTime(0.035, at + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.001, at + 1.1)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(at)
      osc.stop(at + 1.12)
    })
  }

  private createNoise(ctx: AudioContext, duration: number): AudioBufferSourceNode {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration))
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    return source
  }

  private playClash(ctx: AudioContext) {
    const now = ctx.currentTime

    const noise = this.createNoise(ctx, 0.3)
    const band = ctx.createBiquadFilter()
    const noiseGain = ctx.createGain()
    band.type = 'bandpass'
    band.frequency.setValueAtTime(2600, now)
    band.Q.setValueAtTime(1.1, now)
    noiseGain.gain.setValueAtTime(0.16, now)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22)
    noise.connect(band)
    band.connect(noiseGain)
    noiseGain.connect(ctx.destination)
    noise.start(now)
    noise.stop(now + 0.3)

    ;[260, 390, 520].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = i === 0 ? 'square' : 'sawtooth'
      osc.frequency.setValueAtTime(freq, now)
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.18)
      gain.gain.setValueAtTime(0.055, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.22)
    })
  }

  private playSlash(ctx: AudioContext) {
    const now = ctx.currentTime

    const noise = this.createNoise(ctx, 0.28)
    const high = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    high.type = 'highpass'
    high.frequency.setValueAtTime(700, now)
    high.frequency.exponentialRampToValueAtTime(4200, now + 0.18)
    gain.gain.setValueAtTime(0.12, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
    noise.connect(high)
    high.connect(gain)
    gain.connect(ctx.destination)
    noise.start(now)
    noise.stop(now + 0.28)

    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(920, now)
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.16)
    oscGain.gain.setValueAtTime(0.04, now)
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    osc.connect(oscGain)
    oscGain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.2)
  }

  private playHit(ctx: AudioContext) {
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(150, now)
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22)
    gain.gain.setValueAtTime(0.24, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.28)

    const noise = this.createNoise(ctx, 0.16)
    const low = ctx.createBiquadFilter()
    const noiseGain = ctx.createGain()
    low.type = 'lowpass'
    low.frequency.setValueAtTime(800, now)
    noiseGain.gain.setValueAtTime(0.1, now)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14)
    noise.connect(low)
    low.connect(noiseGain)
    noiseGain.connect(ctx.destination)
    noise.start(now)
    noise.stop(now + 0.16)
  }

  private playWhoosh(ctx: AudioContext) {
    const now = ctx.currentTime
    const noise = this.createNoise(ctx, 0.35)
    const band = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    band.type = 'bandpass'
    band.frequency.setValueAtTime(280, now)
    band.frequency.exponentialRampToValueAtTime(1800, now + 0.28)
    band.Q.setValueAtTime(0.9, now)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.11, now + 0.1)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32)
    noise.connect(band)
    band.connect(gain)
    gain.connect(ctx.destination)
    noise.start(now)
    noise.stop(now + 0.35)
  }

  private playVictory(ctx: AudioContext) {
    const now = ctx.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const at = now + i * 0.11
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, at)
      gain.gain.setValueAtTime(0.001, at)
      gain.gain.linearRampToValueAtTime(0.07, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.55)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(at)
      osc.stop(at + 0.58)
    })
  }

  private playBoop(ctx: AudioContext) {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(720, now)
    osc.frequency.exponentialRampToValueAtTime(1080, now + 0.09)
    gain.gain.setValueAtTime(0.08, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.18)
  }

  private playTaunt(ctx: AudioContext) {
    const now = ctx.currentTime
    ;[440, 660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const at = now + i * 0.09
      osc.type = i === 2 ? 'square' : 'triangle'
      osc.frequency.setValueAtTime(freq, at)
      gain.gain.setValueAtTime(0.001, at)
      gain.gain.linearRampToValueAtTime(0.05, at + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.14)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(at)
      osc.stop(at + 0.16)
    })
  }

  private playLofiStep(ctx: AudioContext) {
    const now = ctx.currentTime
    const s = this.step++ % 4

    // Fmaj9 -> Em7 -> Dm9 -> Cmaj9
    const chords = [
      [174.61, 220.0, 261.63, 329.63, 392.0],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 174.61, 220.0, 261.63, 329.63],
      [130.81, 164.81, 196.0, 246.94, 293.66],
    ]
    const chord = chords[s]

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(920, now)
    filter.connect(ctx.destination)

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = idx === 0 ? 'sine' : 'triangle'
      osc.frequency.setValueAtTime(freq, now)
      // Subtle detune shimmer
      osc.detune.setValueAtTime(idx % 2 === 0 ? -4 : 4, now)

      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.032, now + 0.06)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7)

      osc.connect(gain)
      gain.connect(filter)
      osc.start(now)
      osc.stop(now + 0.72)
    })
  }

  private playTechnoKick(
    ctx: AudioContext,
    at: number,
    bus: BiquadFilterNode
  ) {
    const sub = ctx.createOscillator()
    const subGain = ctx.createGain()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(145, at)
    sub.frequency.exponentialRampToValueAtTime(42, at + 0.18)
    subGain.gain.setValueAtTime(0.65, at)
    subGain.gain.exponentialRampToValueAtTime(0.001, at + 0.36)
    sub.connect(subGain)
    subGain.connect(bus)
    sub.start(at)
    sub.stop(at + 0.38)

    const punch = ctx.createOscillator()
    const punchGain = ctx.createGain()
    punch.type = 'triangle'
    punch.frequency.setValueAtTime(180, at)
    punch.frequency.exponentialRampToValueAtTime(55, at + 0.045)
    punchGain.gain.setValueAtTime(0.32, at)
    punchGain.gain.exponentialRampToValueAtTime(0.001, at + 0.06)
    punch.connect(punchGain)
    punchGain.connect(bus)
    punch.start(at)
    punch.stop(at + 0.07)
  }

  private playTechnoBass(
    ctx: AudioContext,
    at: number,
    step: number,
    bus: BiquadFilterNode
  ) {
    const notes = [55, 65.4, 73.4, 82.4]
    const note = notes[step % notes.length]

    const sub = ctx.createOscillator()
    const subGain = ctx.createGain()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(note, at)
    subGain.gain.setValueAtTime(0.001, at)
    subGain.gain.linearRampToValueAtTime(0.22, at + 0.012)
    subGain.gain.exponentialRampToValueAtTime(0.001, at + 0.17)
    sub.connect(subGain)
    subGain.connect(bus)
    sub.start(at)
    sub.stop(at + 0.19)

    const saw = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    saw.type = 'sawtooth'
    saw.frequency.setValueAtTime(note * 2, at)
    saw.detune.setValueAtTime(step % 2 === 0 ? -7 : 7, at)
    filter.type = 'lowpass'
    filter.Q.setValueAtTime(6.5, at)
    filter.frequency.setValueAtTime(520, at)
    filter.frequency.exponentialRampToValueAtTime(140, at + 0.16)
    gain.gain.setValueAtTime(0.14, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18)
    saw.connect(filter)
    filter.connect(gain)
    gain.connect(bus)
    saw.start(at)
    saw.stop(at + 0.2)
  }

  private playTechnoArp(
    ctx: AudioContext,
    at: number,
    step: number,
    bus: BiquadFilterNode
  ) {
    const arpNotes = [
      130.81, 155.56, 196.0, 233.08, 261.63, 196.0, 155.56, 174.61,
    ]
    const freq = arpNotes[step % arpNotes.length]
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(freq, at)

    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(step % 2 === 1 ? 1400 : 750, at)

    const peak = step % 2 === 1 ? 0.06 : 0.03
    gain.gain.setValueAtTime(0.001, at)
    gain.gain.linearRampToValueAtTime(peak, at + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(bus)
    osc.start(at)
    osc.stop(at + 0.19)
  }

  private playTechnoStep(ctx: AudioContext) {
    const now = ctx.currentTime
    const bus = this.getTechnoBus(ctx).input
    const s = this.step++ % 16

    if (s % 4 === 0) this.playTechnoKick(ctx, now, bus)
    if (s % 2 === 0) this.playTechnoArp(ctx, now, s, bus)
    if (s % 4 !== 0) this.playTechnoBass(ctx, now, s, bus)
  }

  private playAcousticStep(ctx: AudioContext) {
    const now = ctx.currentTime
    const s = this.step++ % 16

    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 493.88],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ]
    const chord = chords[Math.floor(s / 4) % chords.length]
    const freq = chord[s % 4]

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = s % 2 === 0 ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(freq, now)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.09, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.46)
  }
}

export const soundtrack = new SoundtrackEngine()
