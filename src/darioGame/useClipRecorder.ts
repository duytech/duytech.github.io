import { useCallback, useEffect, useRef, useState } from 'react'

export type RecordingMessage = 'recordingCancelled' | 'recordingFailed'

export interface Clip {
  url: string
  fileName: string
  worksOnX: boolean
}

const CLIP_FRAMES_PER_SECOND = 30
const CLIP_BITS_PER_SECOND = 8_000_000

// X needs MP4 with H.264 and AAC; the rest are fallbacks for browsers that cannot write it.
const X_CLIP_TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E028,mp4a.40.2']
const OTHER_CLIP_TYPES = ['video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4']

export const canRecord = typeof MediaRecorder !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype

/** Records a canvas and an audio stream into a downloadable clip. */
export function useClipRecorder() {
  const recordingRef = useRef<{ recorder: MediaRecorder; discarded: boolean } | null>(null)
  const [recording, setRecording] = useState(false)
  const [clip, setClip] = useState<Clip | null>(null)
  const [message, setMessage] = useState<RecordingMessage | null>(null)

  // Stable, so game loops can list it as an effect dependency without restarting.
  const stopRecording = useCallback((discard = false) => {
    const current = recordingRef.current
    if (!current) {
      return
    }
    recordingRef.current = null
    current.discarded = discard
    if (current.recorder.state !== 'inactive') {
      current.recorder.stop()
    }
    setRecording(false)
  }, [])

  const isRecording = useCallback(() => recordingRef.current !== null, [])

  // The browser stops drawing hidden tabs, which would leave a frozen part in the clip.
  useEffect(() => {
    function handleVisibilityChange() {
      if (!document.hidden || !recordingRef.current) {
        return
      }
      stopRecording(true)
      setMessage('recordingCancelled')
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [stopRecording])

  useEffect(() => () => stopRecording(true), [stopRecording])

  useEffect(
    () => () => {
      if (clip) {
        URL.revokeObjectURL(clip.url)
      }
    },
    [clip],
  )

  /** Draw the first frame before calling: X shows it as the preview picture. */
  function startRecording(canvas: HTMLCanvasElement, audioStream: MediaStream) {
    setClip(null)
    setMessage(null)
    const videoTracks = canvas.captureStream(CLIP_FRAMES_PER_SECOND).getVideoTracks()
    try {
      const stream = new MediaStream([...videoTracks, ...audioStream.getAudioTracks()])
      const mimeType = [...X_CLIP_TYPES, ...OTHER_CLIP_TYPES].find((type) => MediaRecorder.isTypeSupported(type))
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: CLIP_BITS_PER_SECOND })
      const current = { recorder, discarded: false }
      const chunks: Blob[] = []
      recorder.ondataavailable = (event) => chunks.push(event.data)
      recorder.onerror = () => {
        stopRecording(true)
        current.discarded = true
        setMessage('recordingFailed')
      }
      recorder.onstop = () => {
        for (const track of videoTracks) {
          track.stop()
        }
        if (current.discarded) {
          return
        }
        const blob = new Blob(chunks, { type: recorder.mimeType })
        const extension = recorder.mimeType.startsWith('video/mp4') ? 'mp4' : 'webm'
        const worksOnX = mimeType !== undefined && X_CLIP_TYPES.includes(mimeType)
        setClip({ url: URL.createObjectURL(blob), fileName: `dario-game.${extension}`, worksOnX })
      }
      recorder.start()
      recordingRef.current = current
      setRecording(true)
    } catch {
      for (const track of videoTracks) {
        track.stop()
      }
      setMessage('recordingFailed')
    }
  }

  return {
    recording,
    clip,
    message,
    /** Reads the live state, for game loops that run outside React renders. */
    isRecording,
    startRecording,
    stopRecording,
  }
}
