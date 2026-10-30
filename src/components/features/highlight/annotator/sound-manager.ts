import { HighlighterColor, HIGHLIGHTER_SOUND_MAP, PEN_SOUND } from '@/src/types/highlight'

class SoundManager {
  private audioContext: AudioContext | null = null
  private rawBuffers: Map<string, ArrayBuffer> = new Map()
  private audioBuffers: Map<string, AudioBuffer> = new Map()
  private audioElements: Map<string, HTMLAudioElement> = new Map()
  private isMuted: boolean = false
  private volume: number = 50 // 0 to 100, default 50%
  private lastPreviewTime: number = 0
  private currentSource: AudioBufferSourceNode | null = null
  private currentGainNode: GainNode | null = null
  private fallbackAudio: HTMLAudioElement | null = null
  private isPlaying: boolean = false
  private isLoaded: boolean = false
  private strokeStartTime: number = 0
  private stopTimer: ReturnType<typeof setTimeout> | null = null
  private currentOneShot: AudioBufferSourceNode | null = null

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

          if (this.rawBuffers.has(url) && !this.audioBuffers.has(url)) {
            this.initContext()
            if (this.audioContext) {
              const raw = this.rawBuffers.get(url)!
              try {
                const decoded = await this.audioContext.decodeAudioData(raw.slice(0))
                this.audioBuffers.set(url, decoded)
              } catch {}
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

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(100, volume))
    if (this.volume === 0) {
      this.isMuted = true
    } else if (this.isMuted && this.volume > 0) {
      this.isMuted = false
    }

    const currentGain = this.getEffectiveGain()
    if (this.currentGainNode && this.audioContext && this.audioContext.state === 'running') {
      try {
        this.currentGainNode.gain.setValueAtTime(currentGain, this.audioContext.currentTime)
      } catch {}
    }
    if (this.fallbackAudio) {
      try {
        this.fallbackAudio.volume = Math.min(1.0, Math.max(0, currentGain))
      } catch {}
    }
  }

  public getVolume(): number {
    return this.volume
  }

  public getEffectiveGain(customVol?: number): number {
    if (this.isMuted) return 0
    const vol = customVol !== undefined ? customVol : this.volume
    // 50% is the baseline default volume (equivalent to previous 0.8)
    return Math.max(0, (vol / 50) * 0.8)
  }

  public playVolumePreview(volumeLevel?: number) {
    if (typeof window === 'undefined') return
    const vol = volumeLevel !== undefined ? volumeLevel : this.volume
    if (vol <= 0 || this.isMuted) return

    const now = Date.now()
    if (now - this.lastPreviewTime < 100) return
    this.lastPreviewTime = now

    this.initContext()
    const targetGain = Math.max(0.01, (vol / 50) * 0.8)

    const buffer = this.audioBuffers.get(PEN_SOUND)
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
        gainNode.gain.setValueAtTime(targetGain, this.audioContext.currentTime)
        gainNode.gain.setValueAtTime(targetGain, this.audioContext.currentTime + 0.14)
        gainNode.gain.linearRampToValueAtTime(0.001, this.audioContext.currentTime + 0.24)

        source.connect(gainNode)
        gainNode.connect(this.audioContext.destination)
        source.start(0)
        this.currentOneShot = source

        setTimeout(() => {
          try {
            source.stop()
            source.disconnect()
          } catch {}
          if (this.currentOneShot === source) {
            this.currentOneShot = null
          }
        }, 250)
        return
      } catch {}
    }

    const fallback = this.audioElements.get(PEN_SOUND)
    if (fallback) {
      try {
        const clone = fallback.cloneNode() as HTMLAudioElement
        clone.volume = Math.min(1.0, Math.max(0, targetGain))
        clone.play().catch(() => {})
        setTimeout(() => {
          try {
            clone.pause()
          } catch {}
        }, 240)
      } catch {}
    }
  }

  public playOneShot(
    tool: 'highlighter' | 'pen',
    highlighterColor: HighlighterColor = 'yellow',
    customVolume?: number
  ) {
    if (this.isMuted || typeof window === 'undefined') return
    this.initContext()

    const targetGain =
      customVolume !== undefined ? customVolume : this.getEffectiveGain()
    if (targetGain <= 0) return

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
        gainNode.gain.setValueAtTime(targetGain, this.audioContext.currentTime)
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

    const fallback = this.audioElements.get(soundUrl)
    if (fallback) {
      try {
        const clone = fallback.cloneNode() as HTMLAudioElement
        clone.volume = Math.min(1.0, Math.max(0, targetGain))
        clone.play().catch(() => {})
      } catch {}
    }
  }

  public startDrawingSound(
    tool: 'highlighter' | 'pen',
    highlighterColor: HighlighterColor = 'yellow'
  ) {
    if (this.isMuted || typeof window === 'undefined' || this.isPlaying) return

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

    const buffer = this.audioBuffers.get(soundUrl)
    const effectiveGain = this.getEffectiveGain()
    if (effectiveGain <= 0) return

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
        gainNode.gain.setValueAtTime(effectiveGain, this.audioContext.currentTime)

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

    try {
      if (this.fallbackAudio) {
        this.fallbackAudio.pause()
        this.fallbackAudio.currentTime = 0
        this.fallbackAudio = null
      }
      const preloaded = this.audioElements.get(soundUrl)
      const audio = preloaded ? (preloaded.cloneNode() as HTMLAudioElement) : new Audio(soundUrl)
      audio.volume = Math.min(1.0, Math.max(0, effectiveGain))
      audio.loop = true
      audio.play().catch(() => {})
      this.fallbackAudio = audio
      this.isPlaying = true
    } catch {}
  }

  public stopDrawingSound(fadeOut: boolean = true) {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer)
      this.stopTimer = null
    }
    if (!this.isPlaying) return
    this.isPlaying = false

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
