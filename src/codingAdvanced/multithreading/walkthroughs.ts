import type { Lang } from '../../i18n.ts'

export type WorkerState = 'notStarted' | 'waiting' | 'arrived' | 'passed'

export interface WalkthroughStep {
  /** Code line numbers, counted from 1. */
  mainLine?: number
  workerLine?: number
  gateOpen: boolean
  /** Only the workers that change in this step, by worker number. */
  workerChanges?: Record<number, WorkerState>
  /** Printed by the main thread when mainLine is set, otherwise by a worker. */
  output?: string
  note: Record<Lang, string>
}

export interface Walkthrough {
  title: string
  workerCount: number
  code: string
  steps: WalkthroughStep[]
}

export function outputLineNumber(step: WalkthroughStep): number | undefined {
  return step.mainLine ?? step.workerLine
}

export function workerStatesAt(walkthrough: Walkthrough, stepIndex: number): WorkerState[] {
  const workerStates = new Array<WorkerState>(walkthrough.workerCount).fill('notStarted')
  const stepsSoFar = walkthrough.steps.slice(0, stepIndex + 1)
  for (const step of stepsSoFar) {
    const workerChanges = Object.entries(step.workerChanges ?? {})
    for (const [workerNumber, workerState] of workerChanges) {
      workerStates[Number(workerNumber) - 1] = workerState
    }
  }

  return workerStates
}

export const autoResetEventWalkthrough: Walkthrough = {
  title: 'AutoResetEvent',
  workerCount: 3,
  code: `using var turnstile = new AutoResetEvent(initialState: false);

for (var number = 1; number <= 3; number++)
{
    var workerName = $"Worker {number}";
    var worker = new Thread(() => WaitForTurn(workerName));
    worker.Start();
}

for (var turn = 1; turn <= 3; turn++)
{
    Thread.Sleep(500);
    Console.WriteLine($"Set() call {turn}");
    turnstile.Set();
}

Thread.Sleep(500);

void WaitForTurn(string workerName)
{
    turnstile.WaitOne();
    Console.WriteLine($"  {workerName} passes");
}`,
  steps: [
    {
      mainLine: 1,
      gateOpen: false,
      note: { vi: 'Tạo cổng, ban đầu đóng.', en: 'Create the gate. It starts closed.' },
    },
    {
      mainLine: 7,
      workerLine: 21,
      gateOpen: false,
      workerChanges: { 1: 'waiting', 2: 'waiting', 3: 'waiting' },
      note: { vi: 'Ba worker khởi động và đều dừng ở WaitOne().', en: 'Three workers start, and all of them stop at WaitOne().' },
    },
    {
      mainLine: 13,
      workerLine: 21,
      gateOpen: false,
      output: 'Set() call 1',
      note: { vi: 'Main thread in ra trước, cổng vẫn đóng.', en: 'The main thread prints first. The gate is still closed.' },
    },
    {
      mainLine: 14,
      gateOpen: true,
      note: { vi: 'Set() mở cổng cho đúng một worker.', en: 'Set() opens the gate for exactly one worker.' },
    },
    {
      workerLine: 22,
      gateOpen: false,
      workerChanges: { 2: 'passed' },
      output: '  Worker 2 passes',
      note: { vi: 'Worker 2 qua, cổng tự đóng lại. Còn hai worker phải chờ.', en: 'Worker 2 passes and the gate closes by itself. Two workers still wait.' },
    },
    {
      mainLine: 13,
      workerLine: 21,
      gateOpen: false,
      output: 'Set() call 2',
      note: { vi: 'Vòng lặp chạy lần hai, vẫn là dòng 13.', en: 'The loop runs a second time, on line 13 again.' },
    },
    {
      mainLine: 14,
      gateOpen: true,
      note: { vi: 'Set() mở cổng cho một worker nữa.', en: 'Set() opens the gate for one more worker.' },
    },
    {
      workerLine: 22,
      gateOpen: false,
      workerChanges: { 1: 'passed' },
      output: '  Worker 1 passes',
      note: { vi: 'Worker 1 qua, cổng lại tự đóng. Thứ tự worker không được đảm bảo.', en: 'Worker 1 passes and the gate closes again. The order of the workers is not guaranteed.' },
    },
    {
      mainLine: 13,
      workerLine: 21,
      gateOpen: false,
      output: 'Set() call 3',
      note: { vi: 'Lần lặp cuối, Worker 3 vẫn đang chờ.', en: 'The last time around, Worker 3 is still waiting.' },
    },
    {
      mainLine: 14,
      gateOpen: true,
      note: { vi: 'Set() mở cổng lần thứ ba.', en: 'Set() opens the gate for the third time.' },
    },
    {
      workerLine: 22,
      gateOpen: false,
      workerChanges: { 3: 'passed' },
      output: '  Worker 3 passes',
      note: { vi: 'Worker 3 qua. Ba worker cần đúng ba lần Set().', en: 'Worker 3 passes. Three workers needed exactly three Set() calls.' },
    },
  ],
}

export const manualResetEventWalkthrough: Walkthrough = {
  title: 'ManualResetEvent',
  workerCount: 5,
  code: `using var gate = new ManualResetEvent(initialState: false);

StartWorker("Worker 1");
StartWorker("Worker 2");
StartWorker("Worker 3");

Thread.Sleep(500);
Console.WriteLine("Set(): open the gate");
gate.Set();

Thread.Sleep(500);
StartWorker("Worker 4");

Thread.Sleep(500);
Console.WriteLine("Reset(): close the gate");
gate.Reset();
StartWorker("Worker 5");

Thread.Sleep(500);
Console.WriteLine("Set(): open it again");
gate.Set();
Thread.Sleep(500);

void StartWorker(string workerName)
{
    var worker = new Thread(() => WaitForGate(workerName));
    worker.Start();
}

void WaitForGate(string workerName)
{
    gate.WaitOne();
    Console.WriteLine($"  {workerName} passes");
}`,
  steps: [
    {
      mainLine: 1,
      gateOpen: false,
      note: { vi: 'Tạo cổng, ban đầu đóng.', en: 'Create the gate. It starts closed.' },
    },
    {
      mainLine: 5,
      workerLine: 32,
      gateOpen: false,
      workerChanges: { 1: 'waiting', 2: 'waiting', 3: 'waiting' },
      note: { vi: 'Ba worker khởi động và đều dừng ở WaitOne().', en: 'Three workers start, and all of them stop at WaitOne().' },
    },
    {
      mainLine: 8,
      workerLine: 32,
      gateOpen: false,
      output: 'Set(): open the gate',
      note: { vi: 'Main thread in ra trước, cổng vẫn đóng.', en: 'The main thread prints first. The gate is still closed.' },
    },
    {
      mainLine: 9,
      gateOpen: true,
      note: { vi: 'Set() mở cổng cho tất cả worker đang chờ.', en: 'Set() opens the gate for every waiting worker.' },
    },
    {
      workerLine: 33,
      gateOpen: true,
      workerChanges: { 1: 'passed' },
      output: '  Worker 1 passes',
      note: { vi: 'Worker 1 qua, cổng vẫn mở.', en: 'Worker 1 passes and the gate stays open.' },
    },
    {
      workerLine: 33,
      gateOpen: true,
      workerChanges: { 2: 'passed' },
      output: '  Worker 2 passes',
      note: { vi: 'Worker 2 cũng qua nhờ cùng một lần Set().', en: 'Worker 2 passes too, thanks to the same Set() call.' },
    },
    {
      workerLine: 33,
      gateOpen: true,
      workerChanges: { 3: 'passed' },
      output: '  Worker 3 passes',
      note: { vi: 'Worker 3 cũng vậy. Thứ tự ba worker có thể khác ở mỗi lần chạy.', en: 'So does Worker 3. The order of these three can change on every run.' },
    },
    {
      mainLine: 12,
      workerLine: 32,
      gateOpen: true,
      workerChanges: { 4: 'arrived' },
      note: { vi: 'Worker 4 tới WaitOne() khi cổng đang mở nên không phải chờ.', en: 'Worker 4 reaches WaitOne() while the gate is open, so it does not wait.' },
    },
    {
      workerLine: 33,
      gateOpen: true,
      workerChanges: { 4: 'passed' },
      output: '  Worker 4 passes',
      note: { vi: 'Worker 4 qua luôn, không cần thêm Set().', en: 'Worker 4 passes right away, with no extra Set() call.' },
    },
    {
      mainLine: 15,
      gateOpen: true,
      output: 'Reset(): close the gate',
      note: { vi: 'Main thread in ra trước khi đóng cổng.', en: 'The main thread prints before it closes the gate.' },
    },
    {
      mainLine: 16,
      gateOpen: false,
      note: { vi: 'Reset() đóng cổng.', en: 'Reset() closes the gate.' },
    },
    {
      mainLine: 17,
      workerLine: 32,
      gateOpen: false,
      workerChanges: { 5: 'waiting' },
      note: { vi: 'Worker 5 tới sau khi cổng đóng nên phải chờ.', en: 'Worker 5 arrives after the gate closed, so it has to wait.' },
    },
    {
      mainLine: 20,
      workerLine: 32,
      gateOpen: false,
      output: 'Set(): open it again',
      note: { vi: 'Main thread in ra, Worker 5 vẫn đang chờ.', en: 'The main thread prints while Worker 5 is still waiting.' },
    },
    {
      mainLine: 21,
      gateOpen: true,
      note: { vi: 'Set() mở cổng lần nữa.', en: 'Set() opens the gate again.' },
    },
    {
      workerLine: 33,
      gateOpen: true,
      workerChanges: { 5: 'passed' },
      output: '  Worker 5 passes',
      note: { vi: 'Worker 5 qua. Cổng vẫn mở vì không ai gọi Reset().', en: 'Worker 5 passes. The gate stays open because nobody calls Reset().' },
    },
  ],
}
