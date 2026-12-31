import { useText } from '../../i18n.ts'
import './MemoryDiagram.css'

const processNames = ['Process A', 'Process B']
const threadNames = ['Thread 1', 'Thread 2']

export function MemoryDiagram() {
  const text = useText().processThread

  return (
    <figure className="memory-diagram">
      <div className="memory-processes">
        {processNames.map((processName) => (
          <div className="memory-process" key={processName}>
            <strong>{processName}</strong>
            <div className="memory-heap">
              <strong>{text.heapLabel}</strong>: {text.heapNote}
            </div>
            <div className="memory-threads">
              {threadNames.map((threadName) => (
                <div className="memory-thread" key={threadName}>
                  <strong>{threadName}</strong>
                  <br />
                  {text.stackLabel}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <figcaption>{text.diagramCaption}</figcaption>
    </figure>
  )
}
