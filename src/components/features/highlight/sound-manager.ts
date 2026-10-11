import { HighlighterColor, HIGHLIGHTER_SOUND_MAP, PEN_SOUND } from '@/src/types/highlight'

class SoundManager {
  private audioContext: AudioContext | null = null
  private audioBuffers: Map<string, AudioBuffer> = new Map()
  private isMuted: boolean = false
  private currentSource: AudioBufferSourceNode | null = null
  private currentGainNode: GainNode | null = null
  private fallbackAudio: HTMLAudioElement | null = null
  private isPlaying: boolean = false
  private isLoaded: boolean = false

  constructor() {
    // AudioContext is initialized on first user interaction
  }

  private initContext() {
    if (!this.audioContext && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (AudioCtx) {
        this.audioContext = new AudioCtx()
      }
    }
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume().catch(() => {})
    }
  }

  public async preloadSounds() {
    if (typeof window === 'undefined' || this.isLoaded) return
    this.initContext()
    if (!this.audioContext) return

    const soundUrls: string[] = [
      PEN_SOUND,
      ...Object.values(HIGHLIGHTER_SOUND_MAP).map((h) => h.sound),
    ]

    await Promise.all(
      soundUrls.map(async (url) => {
        try {
          if (this.audioBuffers.has(url)) return
          const res = await fetch(url)
          if (!res.ok) return
          const arrayBuffer = await res.arrayBuffer()
          if (this.audioContext) {
            const decoded = await this.audioContext.decodeAudioData(arrayBuffer)
            this.audioBuffers.set(url, decoded)
          }
        } catch (err) {
          console.warn(`Could not preload sound ${url}:`, err)
        }
      })
    )

    this.isLoaded = true
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted
    if (muted) {
      this.stopDrawingSound(false)
    }
  }

  public getMuted(): boolean {
    return this.isMuted
  }

  /**
   * Starts playing the sound when a stroke begins.
   * Plays cleanly once; if the stroke lasts longer than the sound duration, loops seamlessly.
   */
  public startDrawingSound(
    tool: 'highlighter' | 'pen',
    highlighterColor: HighlighterColor = 'yellow'
  ) {
    if (this.isMuted || typeof window === 'undefined') return
    if (this.isPlaying) return // already playing for current stroke

    this.initContext()
    if (!this.audioContext) return

    const soundUrl =
      tool === 'highlighter'
        ? HIGHLIGHTER_SOUND_MAP[highlighterColor]?.sound || HIGHLIGHTER_SOUND_MAP.yellow.sound
        : PEN_SOUND

    // Stop any previous active sound immediately before starting fresh
    this.stopDrawingSound(false)

    const buffer = this.audioBuffers.get(soundUrl)
    if (buffer) {
      try {
        const source = this.audioContext.createBufferSource()
        source.buffer = buffer
        // Repeat sound if user draws longer than audio duration
        source.loop = true
        source.playbackRate.value = 1.0 // Pure, clean original audio

        const gainNode = this.audioContext.createGain()
        gainNode.gain.setValueAtTime(0.7, this.audioContext.currentTime)

        source.connect(gainNode)
        gainNode.connect(this.audioContext.destination)

        source.start(0)

        this.currentSource = source
        this.currentGainNode = gainNode
        this.isPlaying = true
      } catch (err) {
        console.warn('Error starting drawing sound:', err)
      }
    } else {
      // Fallback to HTMLAudioElement if buffer is not yet decoded
      try {
        if (this.fallbackAudio) {
          this.fallbackAudio.pause()
          this.fallbackAudio.currentTime = 0
        }
        const audio = new Audio(soundUrl)
        audio.volume = 0.7
        audio.loop = true
        audio.play().catch(() => {})
        this.fallbackAudio = audio
        this.isPlaying = true
      } catch {
        // Ignore playback error
      }
    }
  }

  /**
   * Stops the sound when the stroke ends (pointer up/cancel/leave).
   */
  public stopDrawingSound(fadeOut: boolean = true) {
    if (!this.isPlaying) return
    this.isPlaying = false

    // Stop fallback audio if active
    if (this.fallbackAudio) {
      try {
        this.fallbackAudio.pause()
        this.fallbackAudio.currentTime = 0
        this.fallbackAudio = null
      } catch {}
    }

    const source = this.currentSource
    const gainNode = this.currentGainNode
    this.currentSource = null
    this.currentGainNode = null

    if (!source || !this.audioContext) return

    try {
      if (fadeOut && gainNode) {
        // Fast 40ms fade-out to prevent speaker pop
        const now = this.audioContext.currentTime
        gainNode.gain.setValueAtTime(gainNode.gain.value, now)
        gainNode.gain.linearRampToValueAtTime(0.001, now + 0.04)
        setTimeout(() => {
          try {
            source.stop()
            source.disconnect()
          } catch {}
        }, 50)
      } else {
        source.stop()
        source.disconnect()
      }
    } catch {
      // Ignore if already stopped
    }
  }
}

export const soundManager = new SoundManager()
