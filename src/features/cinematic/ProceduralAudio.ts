export class ProceduralAudio {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private sources: AudioScheduledSourceNode[] = []
  private playing = false

  async start(profile: "meadow" | "space") {
    if (this.playing) return
    const AudioContextClass = window.AudioContext
    if (!AudioContextClass) return
    this.context = this.context ?? new AudioContextClass()
    await this.context.resume()

    this.master = this.context.createGain()
    this.master.gain.value = profile === "meadow" ? 0.055 : 0.04
    this.master.connect(this.context.destination)

    if (profile === "meadow") {
      this.createDrone(55, 0.018)
      this.createDrone(82.4, 0.008)
      this.createNoise(0.012, 420, 0.42)
    } else {
      this.createDrone(36.7, 0.028)
      this.createDrone(73.4, 0.012)
      this.createNoise(0.008, 180, 0.25)
    }
    this.playing = true
  }

  setVolume(value: number) {
    if (!this.context || !this.master) return
    this.master.gain.setTargetAtTime(Math.max(0, Math.min(1, value)) * 0.075, this.context.currentTime, 0.08)
  }

  stop() {
    for (const source of this.sources) {
      try {
        source.stop()
      } catch {
        // A source may already have ended.
      }
    }
    this.sources = []
    this.master?.disconnect()
    this.master = null
    this.playing = false
  }

  dispose() {
    this.stop()
    void this.context?.close()
    this.context = null
  }

  private createDrone(frequency: number, gain: number) {
    if (!this.context || !this.master) return
    const oscillator = this.context.createOscillator()
    const volume = this.context.createGain()
    oscillator.type = "sine"
    oscillator.frequency.value = frequency
    volume.gain.value = gain
    oscillator.connect(volume)
    volume.connect(this.master)
    oscillator.start()
    this.sources.push(oscillator)
  }

  private createNoise(gain: number, cutoff: number, q: number) {
    if (!this.context || !this.master) return
    const length = this.context.sampleRate * 4
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1
      last = last * 0.985 + white * 0.015
      data[i] = last
    }
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const filter = this.context.createBiquadFilter()
    filter.type = "lowpass"
    filter.frequency.value = cutoff
    filter.Q.value = q
    const volume = this.context.createGain()
    volume.gain.value = gain
    source.connect(filter)
    filter.connect(volume)
    volume.connect(this.master)
    source.start()
    this.sources.push(source)
  }
}
