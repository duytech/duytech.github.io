export const threadSwitchCode = `ShowThread("1. Main starts");

await Task.Run(() => ShowThread("2. Inside Task.Run"));
ShowThread("3. After Task.Run");

await Task.Delay(1000);
ShowThread("4. After Task.Delay");

void ShowThread(string step)
{
    int threadId = Environment.CurrentManagedThreadId;
    bool isPoolThread = Thread.CurrentThread.IsThreadPoolThread;
    Console.WriteLine($"{step}: thread {threadId}, pool thread: {isPoolThread}");
}`

export const manyTasksCode = `using System.Diagnostics;

var waitingTasks = new List<Task>();
for (var number = 1; number <= 10_000; number++)
{
    waitingTasks.Add(Task.Delay(2000));
}

using Process currentProcess = Process.GetCurrentProcess();
Console.WriteLine($"Waiting tasks: {waitingTasks.Count}");
Console.WriteLine($"Threads the OS sees: {currentProcess.Threads.Count}");

await Task.WhenAll(waitingTasks);`
