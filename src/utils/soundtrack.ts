export type TrackMode = 'lofi' | 'techno' | 'acoustic' | 'muted'

class SoundtrackEngine {
  private ctx: AudioContext | null = null
  private timer: number | null = null
  private step = 0
  private mode: TrackMode = 'muted'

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

  public getMode(): TrackMode {
    return this.mode
  }

  public start(mode: TrackMode) {
    this.stop()
    this.mode = mode
    if (mode === 'muted') return

    const ctx = this.ensureContext()
    if (!ctx) return

    this.step = 0
    if (mode === 'lofi') {
      // 82 BPM -> gentle quarter-bar / 8th-note Rhodes pulse (~731ms per chord step)
      const intervalMs = Math.round((60 / 82) * 1000)
      this.playLofiStep(ctx)
      this.timer = window.setInterval(() => this.playLofiStep(ctx), intervalMs)
    } else if (mode === 'techno') {
      // 122 BPM -> 8th note pulse (~245ms)
      const intervalMs = Math.round((60 / 122 / 2) * 1000)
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

  private playTechnoStep(ctx: AudioContext) {
    const now = ctx.currentTime
    const s = this.step++ % 16

    if (s % 2 === 0) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(110, now)
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14)

      gain.gain.setValueAtTime(0.22, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.19)
    }

    const arpNotes = [130.81, 155.56, 196.0, 233.08, 261.63, 196.0, 155.56, 174.61]
    const freq = arpNotes[s % arpNotes.length]
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(freq, now)

    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(s % 2 === 1 ? 1400 : 750, now)

    const peak = s % 2 === 1 ? 0.08 : 0.035
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(peak, now + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.22)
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
