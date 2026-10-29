import { HighlighterColor, HIGHLIGHTER_SOUND_MAP, PEN_SOUND } from '@/src/types/highlight'

class SoundManager {
  private audioContext: AudioContext | null = null
  private rawBuffers: Map<string, ArrayBuffer> = new Map()
  private audioBuffers: Map<string, AudioBuffer> = new Map()
  private audioElements: Map<string, HTMLAudioElement> = new Map()
  private isMuted: boolean = false
  private currentSource: AudioBufferSourceNode | null = null
  private currentGainNode: GainNode | null = null
  private fallbackAudio: HTMLAudioElement | null = null
  private isPlaying: boolean = false
  private isLoaded: boolean = false
  private strokeStartTime: number = 0
  private stopTimer: ReturnType<typeof setTimeout> | null = null
  private currentOneShot: AudioBufferSourceNode | null = null

  constructor() {
    // AudioContext is initialized on first user interaction
  }

  private initContext() {
    if (typeof window === 'undefined') return

    if (!this.audioContext) {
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

  public unlockAudio() {
    this.initContext()
  }

  public async preloadSounds() {
    if (typeof window === 'undefined') return

    const soundUrls: string[] = [
      PEN_SOUND,
      ...Object.values(HIGHLIGHTER_SOUND_MAP).map((h) => h.sound),
    ]

    // Pre-create HTMLAudioElements as instant reliable fallback
    soundUrls.forEach((url) => {
      try {
        if (!this.audioElements.has(url)) {
          const audio = new Audio(url)
          audio.preload = 'auto'
          audio.volume = 0.8
          this.audioElements.set(url, audio)
        }
      } catch {}
    })

    // Fetch ArrayBuffers for Web Audio API
    await Promise.all(
      soundUrls.map(async (url) => {
        try {
          if (!this.rawBuffers.has(url)) {
            const res = await fetch(url)
            if (res.ok) {
              const arrayBuffer = await res.arrayBuffer()
              this.rawBuffers.set(url, arrayBuffer)
            }
          }

          // If audioContext is available, decode now
          if (this.rawBuffers.has(url) && !this.audioBuffers.has(url)) {
            this.initContext()
            if (this.audioContext) {
              const raw = this.rawBuffers.get(url)!
              // Clone arrayBuffer because decodeAudioData detaches it
              const copy = raw.slice(0)
              try {
                const decoded = await this.audioContext.decodeAudioData(copy)
                this.audioBuffers.set(url, decoded)
              } catch {
                // If decode failed because suspended, we still have rawBuffers to decode on first user gesture
              }
            }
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
      if (this.stopTimer) {
        clearTimeout(this.stopTimer)
        this.stopTimer = null
      }
      this.stopDrawingSound(false)
      if (this.currentOneShot) {
        try {
          this.currentOneShot.stop()
          this.currentOneShot.disconnect()
        } catch {}
        this.currentOneShot = null
      }
    }
  }

  public getMuted(): boolean {
    return this.isMuted
  }

  /**
   * Play a one-shot sound (e.g. on color selection or highlight placement)
   */
  public playOneShot(
    tool: 'highlighter' | 'pen',
    highlighterColor: HighlighterColor = 'yellow',
    volume: number = 0.8
  ) {
    if (this.isMuted || typeof window === 'undefined') return
    this.initContext()

    const soundUrl =
      tool === 'highlighter'
        ? HIGHLIGHTER_SOUND_MAP[highlighterColor]?.sound || HIGHLIGHTER_SOUND_MAP.yellow.sound
        : PEN_SOUND

    const buffer = this.audioBuffers.get(soundUrl)
    if (buffer && this.audioContext) {
      try {
        if (this.audioContext.state === 'suspended') {
          this.audioContext.resume().catch(() => {})
        }
        if (this.currentOneShot) {
          try {
            this.currentOneShot.stop()
            this.currentOneShot.disconnect()
          } catch {}
          this.currentOneShot = null
        }
        const source = this.audioContext.createBufferSource()
        source.buffer = buffer
        source.loop = false
        const gainNode = this.audioContext.createGain()
        gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime)
        source.connect(gainNode)
        gainNode.connect(this.audioContext.destination)
        source.onended = () => {
          if (this.currentOneShot === source) {
            this.currentOneShot = null
          }
        }
        source.start(0)
        this.currentOneShot = source
        return
      } catch {}
    }

    // Fallback: Audio element
    const fallback = this.audioElements.get(soundUrl)
    if (fallback) {
      try {
        const clone = fallback.cloneNode() as HTMLAudioElement
        clone.volume = volume
        clone.play().catch(() => {})
      } catch {}
    }
  }

  /**
   * Starts playing the sound when a stroke begins.
   * Loops seamlessly until stopDrawingSound is called.
   */
  public startDrawingSound(
    tool: 'highlighter' | 'pen',
    highlighterColor: HighlighterColor = 'yellow'
  ) {
    if (this.isMuted || typeof window === 'undefined') return
    if (this.isPlaying) return

    if (this.stopTimer) {
      clearTimeout(this.stopTimer)
      this.stopTimer = null
    }

    this.initContext()

    const soundUrl =
      tool === 'highlighter'
        ? HIGHLIGHTER_SOUND_MAP[highlighterColor]?.sound || HIGHLIGHTER_SOUND_MAP.yellow.sound
        : PEN_SOUND

    this.stopDrawingSound(false)
    this.strokeStartTime = Date.now()

    // Try Web Audio API first
    const buffer = this.audioBuffers.get(soundUrl)
    if (buffer && this.audioContext) {
      try {
        if (this.audioContext.state === 'suspended') {
          this.audioContext.resume().catch(() => {})
        }

        const source = this.audioContext.createBufferSource()
        source.buffer = buffer
        source.loop = true
        source.playbackRate.value = 1.0

        const gainNode = this.audioContext.createGain()
        gainNode.gain.setValueAtTime(0.8, this.audioContext.currentTime)

        source.connect(gainNode)
        gainNode.connect(this.audioContext.destination)

        source.start(0)

        this.currentSource = source
        this.currentGainNode = gainNode
        this.isPlaying = true
        return
      } catch (err) {
        console.warn('Web Audio error, falling back to HTMLAudioElement:', err)
      }
    }

    // If buffer was not ready but rawBuffer exists, try decoding in-flight
    if (this.rawBuffers.has(soundUrl) && this.audioContext && !this.audioBuffers.has(soundUrl)) {
      try {
        const raw = this.rawBuffers.get(soundUrl)!
        this.audioContext
          .decodeAudioData(raw.slice(0))
          .then((decoded) => {
            this.audioBuffers.set(soundUrl, decoded)
          })
          .catch(() => {})
      } catch {}
    }

    // Instant HTML5 Audio fallback
    try {
      if (this.fallbackAudio) {
        this.fallbackAudio.pause()
        this.fallbackAudio.currentTime = 0
        this.fallbackAudio = null
      }

      const preloaded = this.audioElements.get(soundUrl)
      const audio = preloaded ? (preloaded.cloneNode() as HTMLAudioElement) : new Audio(soundUrl)
      audio.volume = 0.8
      audio.loop = true
      audio.play().catch(() => {})
      this.fallbackAudio = audio
      this.isPlaying = true
    } catch {}
  }

  /**
   * Stops the sound when the stroke ends (pointer up/cancel/leave).
   */
  public stopDrawingSound(fadeOut: boolean = true) {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer)
      this.stopTimer = null
    }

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
      if (fadeOut && gainNode && this.audioContext.state === 'running') {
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
      try {
        source.stop()
        source.disconnect()
      } catch {}
    }
  }
}

export const soundManager = new SoundManager()
