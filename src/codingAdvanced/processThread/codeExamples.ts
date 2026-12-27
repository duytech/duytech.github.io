export const processCode = `using System.Diagnostics;

var startInfo = new ProcessStartInfo("dotnet", "--version")
{
    RedirectStandardOutput = true,
};

using Process childProcess = Process.Start(startInfo)!;
string output = childProcess.StandardOutput.ReadToEnd();
childProcess.WaitForExit();

Console.WriteLine($"Parent process: {Environment.ProcessId}");
Console.WriteLine($"Child process: {childProcess.Id}");
Console.WriteLine($"Output: {output.Trim()}");
Console.WriteLine($"Exit code: {childProcess.ExitCode}"); // 0`

export const threadCode = `var totalCount = 0;

var firstThread = new Thread(CountToOneMillion);
var secondThread = new Thread(CountToOneMillion);

firstThread.Start();
secondThread.Start();

firstThread.Join();
secondThread.Join();
Console.WriteLine(totalCount); // 2000000

void CountToOneMillion()
{
    for (var step = 0; step < 1_000_000; step++)
    {
        Interlocked.Increment(ref totalCount);
    }
}`

export const sharedMemoryWriterCode = `using System.IO.MemoryMappedFiles;

using var sharedMemory = MemoryMappedFile.CreateNew("shared-counter", capacity: 4);
using var accessor = sharedMemory.CreateViewAccessor();

accessor.Write(position: 0, value: 42);
Console.ReadLine(); // Keep process A alive while B reads`

export const sharedMemoryReaderCode = `using System.IO.MemoryMappedFiles;

using var sharedMemory = MemoryMappedFile.OpenExisting("shared-counter");
using var accessor = sharedMemory.CreateViewAccessor();

int sharedValue = accessor.ReadInt32(position: 0);
Console.WriteLine(sharedValue); // 42`
