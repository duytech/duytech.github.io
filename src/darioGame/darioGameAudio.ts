import { FRAMES_PER_SECOND, type Game } from './darioGame.ts'

// Original chiptune loop: C - Am - F - G at 150 bpm, one eighth note every 6 frames.
const FRAMES_PER_NOTE = 6
const NOTES_PER_BAR = 8
const CHORDS = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
const ARPEGGIO = [0, 1, 2, 1, 2, 1, 0, 2]
const FINISH_MELODY = [72, 76, 79, 84, 79, 84, 88]

const ATTACK_SECONDS = 0.005
const RELEASE_SECONDS = 0.02

const noteFrequency = (note: number) => 440 * 2 ** ((note - 69) / 12)

interface Tone {
  wave: 'square' | 'triangle' | PeriodicWave
  frequency: number
  endFrequency?: number
  /** Seconds from now. */
  delay?: number
  duration: number
  volume: number
  /** hold: steady then a short release, decay: rings out, fade: straight line to silence. */
  envelope: 'hold' | 'decay' | 'fade'
}

/** Square wave that is high for only a quarter of each cycle, the thin sound of old consoles. */
function createPulseWave(context: AudioContext) {
  const real = new Float32Array(32)
  for (let harmonic = 1; harmonic < real.length; harmonic++) {
    real[harmonic] = (4 / (harmonic * Math.PI)) * Math.sin(harmonic * Math.PI * 0.25)
  }
  return context.createPeriodicWave(real, new Float32Array(real.length), { disableNormalization: true })
}

export type GameAudio = ReturnType<typeof createGameAudio>

/** Create it from a click: browsers keep audio suspended otherwise. */
export function createGameAudio() {
  const context = new AudioContext()
  const pulseWave = createPulseWave(context)
  const speaker = context.createGain()
  speaker.gain.value = 0
  speaker.connect(context.destination)
  const recording = context.createMediaStreamDestination()
  // Chrome leaves silent parts out of the recording, so an inaudible signal keeps sound and picture in step.
  const keepAlive = context.createConstantSource()
  keepAlive.offset.value = 0.00001
  keepAlive.connect(recording)
  keepAlive.start()

  function playTone({ wave, frequency, endFrequency, delay = 0, duration, volume, envelope }: Tone) {
    const start = context.currentTime + delay
    const end = start + duration
    const oscillator = context.createOscillator()
    if (wave instanceof PeriodicWave) {
      oscillator.setPeriodicWave(wave)
    } else {
      oscillator.type = wave
    }
    oscillator.frequency.setValueAtTime(frequency, start)
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, end)
    }

    const gain = context.createGain()
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + ATTACK_SECONDS)
    if (envelope === 'decay') {
      gain.gain.exponentialRampToValueAtTime(volume * Math.exp(-3 * duration), end)
    } else {
      if (envelope === 'hold') {
        gain.gain.setValueAtTime(volume, end - RELEASE_SECONDS)
      }
      gain.gain.linearRampToValueAtTime(0, end)
    }

    oscillator.connect(gain)
    gain.connect(speaker)
    gain.connect(recording)
    oscillator.start(start)
    oscillator.stop(end)
  }

  function playMusic(frame: number) {
    if (frame % FRAMES_PER_NOTE !== 0) {
      return
    }
    const note = frame / FRAMES_PER_NOTE
    const bar = Math.floor(note / NOTES_PER_BAR)
    const beat = note % NOTES_PER_BAR
    const chord = CHORDS[bar % CHORDS.length]
    if (beat % 4 === 0) {
      playTone({ wave: 'triangle', frequency: noteFrequency(chord[0] - 12), duration: 0.75, volume: 0.12, envelope: 'hold' })
    }
    const octave = bar % 2 === 1 && beat === 7 ? 24 : 12
    const duration = (FRAMES_PER_NOTE / FRAMES_PER_SECOND) * 0.95
    playTone({ wave: pulseWave, frequency: noteFrequency(chord[ARPEGGIO[beat]] + octave), duration, volume: 0.06, envelope: 'decay' })
  }

  return {
    recordingStream: recording.stream,
    setSpeakerOn(on: boolean) {
      speaker.gain.value = on ? 1 : 0
    },
    resume: () => context.resume(),
    close: () => context.close(),
    /** Plays the music note and sound effects of the step the game just finished. */
    playStep(game: Game) {
      if (game.endFrame === undefined) {
        playMusic(game.frame)
      }
      for (const event of game.events) {
        if (event.frame !== game.frame) {
          continue
        }
        if (event.kind === 'jump') {
          playTone({ wave: 'square', frequency: 300, endFrequency: 1200, duration: 0.14, volume: 0.05, envelope: 'fade' })
        } else if (event.kind === 'coin' || event.kind === 'box') {
          playTone({ wave: 'square', frequency: noteFrequency(88), duration: 0.07, volume: 0.06, envelope: 'decay' })
          playTone({ wave: 'square', frequency: noteFrequency(95), delay: 0.07, duration: 0.25, volume: 0.06, envelope: 'decay' })
        } else if (event.kind === 'grow' || event.kind === 'flower') {
          for (const [i, note] of [67, 71, 74, 79, 83].entries()) {
            playTone({ wave: pulseWave, frequency: noteFrequency(note), delay: i * 0.06, duration: 0.08, volume: 0.07, envelope: 'hold' })
          }
        } else if (event.kind === 'bossShoot') {
          playTone({ wave: 'square', frequency: 180, endFrequency: 90, duration: 0.2, volume: 0.08, envelope: 'fade' })
        } else if (event.kind === 'clash') {
          playTone({ wave: 'square', frequency: 900, endFrequency: 300, duration: 0.06, volume: 0.05, envelope: 'fade' })
        } else if (event.kind === 'bossHit') {
          playTone({ wave: 'square', frequency: 320, endFrequency: 160, duration: 0.1, volume: 0.08, envelope: 'fade' })
        } else if (event.kind === 'bossDown') {
          for (const [i, note] of [72, 67, 64, 60, 55, 48].entries()) {
            playTone({ wave: 'square', frequency: noteFrequency(note), delay: i * 0.08, duration: 0.12, volume: 0.08, envelope: 'decay' })
          }
        } else if (event.kind === 'shoot') {
          playTone({ wave: 'square', frequency: 1400, endFrequency: 500, duration: 0.08, volume: 0.04, envelope: 'fade' })
        } else if (event.kind === 'hurt') {
          playTone({ wave: 'square', frequency: 600, endFrequency: 200, duration: 0.25, volume: 0.07, envelope: 'fade' })
        } else if (event.kind === 'stomp' || event.kind === 'shot') {
          playTone({ wave: 'square', frequency: 220, endFrequency: 25, duration: 0.18, volume: 0.12, envelope: 'fade' })
        } else if (event.kind === 'lost') {
          playTone({ wave: 'square', frequency: 440, endFrequency: 110, duration: 0.5, volume: 0.08, envelope: 'fade' })
        } else if (event.kind === 'flag') {
          for (const [i, note] of FINISH_MELODY.entries()) {
            const delay = 0.35 + i * 0.13
            playTone({ wave: 'square', frequency: noteFrequency(note), delay, duration: 0.22, volume: 0.08, envelope: 'decay' })
            playTone({ wave: 'triangle', frequency: noteFrequency(note - 24), delay, duration: 0.2, volume: 0.1, envelope: 'hold' })
          }
        }
      }
    },
  }
}
