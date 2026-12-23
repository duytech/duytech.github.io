import { useText } from '../i18n.ts'
import { canRecord, type Clip, type RecordingMessage } from './useClipRecorder.ts'

interface RecordingStatusProps {
  recording: boolean
  message: RecordingMessage | null
  clip: Clip | null
}

/** Hints about recording and the link to the finished clip. */
export function RecordingStatus({ recording, message, clip }: RecordingStatusProps) {
  const text = useText()

  return (
    <>
      {!canRecord && <p className="hint">{text.darioGame.recordingUnsupported}</p>}
      {recording && <p className="hint">{text.darioGame.recordingHint}</p>}
      {message && <p className="hint">{text.darioGame[message]}</p>}
      {clip && (
        <p>
          <a href={clip.url} download={clip.fileName}>
            {text.darioGame.download}
          </a>
          {!clip.worksOnX && <span className="hint"> {text.darioGame.notForX}</span>}
        </p>
      )}
    </>
  )
}
