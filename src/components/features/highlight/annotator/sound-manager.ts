import { HighlighterColor, HIGHLIGHTER_SOUND_MAP, PEN_SOUND } from '@/src/types/highlight'

class SoundManager {
  private audioContext: AudioContext | null = null
  private rawBuffers: Map<string, ArrayBuffer> = new Map()
  private audioBuffers: Map<string, AudioBuffer> = new Map()
  private audioElements: Map<string, HTMLAudioElement> = new Map()
  private preloadPromise: Promise<void> | null = null
  private decodingUrls: Set<string> = new Set()
  private isMuted: boolean = false
  private volume: number = 50 // 0 to 100, default 50%
  private lastPreviewTime: number = 0
  private lastOneShotTime: number = 0
  private lastOneShotUrl: string = ''
  private currentSource: AudioBufferSourceNode | null = null
  private currentGainNode: GainNode | null = null
  private fallbackAudio: HTMLAudioElement | null = null
  private isPlaying: boolean = false
  private isLoaded: boolean = false
  private strokeStartTime: number = 0
  private stopTimer: ReturnType<typeof setTimeout> | null = null
  private currentOneShot: AudioBufferSourceNode | null = null
  private currentOneShotAudio: HTMLAudioElement | null = null
  private oneShotTimer: ReturnType<typeof setTimeout> | null = null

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

  private getOrCreateFallbackAudio(soundUrl: string): HTMLAudioElement | null {
    try {
      let audio = this.audioElements.get(soundUrl)
      if (!audio) {
        audio = new Audio(soundUrl)
        audio.preload = 'auto'
        audio.volume = 0.8
        this.audioElements.set(soundUrl, audio)
      }
      return audio
    } catch {
      return null
    }
  }

  private decodePendingBuffers() {
    if (!this.audioContext) return
    this.rawBuffers.forEach((raw, url) => {
      if (this.audioBuffers.has(url) || this.decodingUrls.has(url) || !this.audioContext) {
        return
      }
      this.decodingUrls.add(url)
      try {
        this.audioContext
          .decodeAudioData(raw.slice(0))
          .then((decoded) => {
            this.audioBuffers.set(url, decoded)
            this.rawBuffers.delete(url)
          })
          .catch(() => {})
          .finally(() => {
            this.decodingUrls.delete(url)
          })
      } catch {
        this.decodingUrls.delete(url)
      }
    })
  }

  public unlockAudio() {
    if (this.audioContext?.state === 'running' && this.rawBuffers.size === 0) {
      return
    }
    this.initContext()
    this.decodePendingBuffers()
  }

  public async preloadSounds() {
    if (typeof window === 'undefined') return
    if (this.isLoaded && this.audioBuffers.size >= 5) return
    if (this.preloadPromise) return this.preloadPromise

    const soundUrls: string[] = [
      PEN_SOUND,
      ...Object.values(HIGHLIGHTER_SOUND_MAP).map((h) => h.sound),
    ]

    this.preloadPromise = (async () => {
      await Promise.all(
        soundUrls.map(async (url) => {
          try {
            if (!this.rawBuffers.has(url) && !this.audioBuffers.has(url)) {
              const res = await fetch(url)
              if (res.ok) {
                const arrayBuffer = await res.arrayBuffer()
                this.rawBuffers.set(url, arrayBuffer)
              }
            }

            if (this.rawBuffers.has(url) && !this.audioBuffers.has(url) && !this.decodingUrls.has(url)) {
              this.initContext()
              if (this.audioContext) {
                const raw = this.rawBuffers.get(url)!
                this.decodingUrls.add(url)
                try {
                  const decoded = await this.audioContext.decodeAudioData(raw.slice(0))
                  this.audioBuffers.set(url, decoded)
                  this.rawBuffers.delete(url)
                } catch {
                  // Keep raw buffer until user gesture unlocks AudioContext
                } finally {
                  this.decodingUrls.delete(url)
                }
              }
            }
          } catch (err) {
            console.warn(`Could not preload sound ${url}:`, err)
          }
        })
      )

      this.isLoaded = true
      this.preloadPromise = null
    })()

    return this.preloadPromise
  }

  private stopOneShot() {
    if (this.oneShotTimer) {
      clearTimeout(this.oneShotTimer)
      this.oneShotTimer = null
    }
    if (this.currentOneShot) {
      try {
        this.currentOneShot.stop()
        this.currentOneShot.disconnect()
      } catch {}
      this.currentOneShot = null
    }
    if (this.currentOneShotAudio) {
      try {
        this.currentOneShotAudio.pause()
        this.currentOneShotAudio.currentTime = 0
      } catch {}
      this.currentOneShotAudio = null
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted
    if (muted) {
      this.stopDrawingSound(false)
      this.stopOneShot()
    }
  }

  public getMuted(): boolean {
    return this.isMuted
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(100, volume))
    if (this.volume === 0) {
      this.isMuted = true
      this.stopDrawingSound(false)
      this.stopOneShot()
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

  public playVolumePreview(
    volumeLevel?: number,
    tool: 'highlighter' | 'pen' = 'highlighter',
    highlighterColor: HighlighterColor = 'yellow'
  ) {
    if (typeof window === 'undefined') return
    const vol = volumeLevel !== undefined ? volumeLevel : this.volume
    if (vol <= 0 || this.isMuted) return

    const now = Date.now()
    if (now - this.lastPreviewTime < 100) return
    this.lastPreviewTime = now

    const targetGain = Math.max(0.01, (vol / 50) * 0.8)
    this.playOneShot(tool, highlighterColor, targetGain)
  }

  public playOneShot(
    tool: 'highlighter' | 'pen',
    highlighterColor: HighlighterColor = 'yellow',
    customVolume?: number
  ) {
    if (this.isMuted || typeof window === 'undefined') return
    this.unlockAudio()

    const targetGain =
      customVolume !== undefined ? customVolume : this.getEffectiveGain()
    if (targetGain <= 0) return

    const soundUrl =
      tool === 'highlighter'
        ? HIGHLIGHTER_SOUND_MAP[highlighterColor]?.sound || HIGHLIGHTER_SOUND_MAP.yellow.sound
        : PEN_SOUND

    const now = Date.now()
    if (now - this.lastOneShotTime < 35 && this.lastOneShotUrl === soundUrl) {
      return
    }
    this.lastOneShotTime = now
    this.lastOneShotUrl = soundUrl

    this.stopOneShot()

    const buffer = this.audioBuffers.get(soundUrl)
    if (buffer && this.audioContext) {
      try {
        if (this.audioContext.state === 'suspended') {
          this.audioContext.resume().catch(() => {})
        }
        const source = this.audioContext.createBufferSource()
        source.buffer = buffer
        source.loop = false
        const gainNode = this.audioContext.createGain()
        const ctxNow = this.audioContext.currentTime
        gainNode.gain.setValueAtTime(targetGain, ctxNow)
        gainNode.gain.setValueAtTime(targetGain, ctxNow + 0.16)
        gainNode.gain.linearRampToValueAtTime(0.001, ctxNow + 0.26)

        source.connect(gainNode)
        gainNode.connect(this.audioContext.destination)
        source.onended = () => {
          if (this.currentOneShot === source) {
            this.currentOneShot = null
          }
        }
        source.start(0)
        this.currentOneShot = source

        this.oneShotTimer = setTimeout(() => {
          try {
            source.stop()
            source.disconnect()
          } catch {}
          if (this.currentOneShot === source) {
            this.currentOneShot = null
          }
          this.oneShotTimer = null
        }, 280)
        return
      } catch {}
    }

    const fallback = this.getOrCreateFallbackAudio(soundUrl)
    try {
      const clone = fallback
        ? (fallback.cloneNode() as HTMLAudioElement)
        : new Audio(soundUrl)
      clone.volume = Math.min(1.0, Math.max(0, targetGain))
      clone.loop = false
      clone.play().catch(() => {})
      this.currentOneShotAudio = clone
      this.oneShotTimer = setTimeout(() => {
        try {
          clone.pause()
          clone.currentTime = 0
        } catch {}
        if (this.currentOneShotAudio === clone) {
          this.currentOneShotAudio = null
        }
        this.oneShotTimer = null
      }, 270)
    } catch {}
  }

  public startDrawingSound(
    tool: 'highlighter' | 'pen',
    highlighterColor: HighlighterColor = 'yellow'
  ) {
    if (this.isMuted || typeof window === 'undefined') return

    // If already actively playing a stroke (and not just waiting in stopTimer), keep playing
    if (this.isPlaying && !this.stopTimer) return

    this.unlockAudio()
    this.stopOneShot()
    this.stopDrawingSound(false)

    const soundUrl =
      tool === 'highlighter'
        ? HIGHLIGHTER_SOUND_MAP[highlighterColor]?.sound || HIGHLIGHTER_SOUND_MAP.yellow.sound
        : PEN_SOUND

    const effectiveGain = this.getEffectiveGain()
    if (effectiveGain <= 0) return

    this.strokeStartTime = Date.now()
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

    try {
      const preloaded = this.getOrCreateFallbackAudio(soundUrl)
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

    if (!this.isPlaying && !this.currentSource && !this.fallbackAudio) return

    const executeStop = (withFade: boolean) => {
      this.isPlaying = false

      if (this.fallbackAudio) {
        try {
          this.fallbackAudio.pause()
          this.fallbackAudio.currentTime = 0
        } catch {}
        this.fallbackAudio = null
      }

      const source = this.currentSource
      const gainNode = this.currentGainNode
      this.currentSource = null
      this.currentGainNode = null

      if (!source || !this.audioContext) return

      try {
        if (withFade && gainNode && this.audioContext.state === 'running') {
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

    if (!fadeOut) {
      executeStop(false)
      return
    }

    const elapsed = Date.now() - this.strokeStartTime
    const minDuration = 180 // Ensure at least 180ms so quick highlights/taps are clearly audible
    const remainingTime = Math.max(0, minDuration - elapsed)

    if (remainingTime > 0) {
      this.stopTimer = setTimeout(() => {
        this.stopTimer = null
        executeStop(true)
      }, remainingTime)
    } else {
      executeStop(true)
    }
  }
}

export const soundManager = new SoundManager()
