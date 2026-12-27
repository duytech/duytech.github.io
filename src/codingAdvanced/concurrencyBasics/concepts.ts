import type { Lang } from '../../i18n.ts'
import type { ScenarioId } from './scenarios.ts'

export interface Concept {
  title: string
  definition: Record<Lang, string>
  example: Record<Lang, string>
  scenarioId: ScenarioId
  tools: string[]
  codeNote: Record<Lang, string>
  code: string
}

export const concepts: Concept[] = [
  {
    title: 'Concurrency',
    definition: {
      vi: 'Nhiều việc cùng tiến triển trong một khoảng thời gian, không nhất thiết chạy cùng một thời điểm. Đây là khái niệm rộng nhất trong ba khái niệm.',
      en: 'Several tasks make progress during the same period, not necessarily at the same moment. This is the broadest of the three concepts.',
    },
    example: {
      vi: 'Một đầu bếp xoay vòng giữa ba món: thái rau món này, đảo chảo món kia, rồi quay lại.',
      en: 'One cook switches between three dishes: chops for one, stirs another, then comes back.',
    },
    scenarioId: 'concurrent',
    tools: ['Thread', 'Task', 'lock', 'Interlocked', 'SemaphoreSlim', 'ConcurrentDictionary', 'Channel<T>'],
    codeNote: {
      vi: 'Hệ điều hành chia lượt chạy cho ba thread nên A, B, C xen kẽ nhau, thứ tự có thể đổi ở mỗi lần chạy. Thread.Sleep giả lập thời gian nấu. Cả ba cùng sửa finishedSteps nên cần Interlocked. Máy nhiều core có thể chạy chúng song song.',
      en: 'The operating system gives the three threads turns, so A, B and C interleave, and the order can change on every run. Thread.Sleep stands in for the cooking time. All three change finishedSteps, so it needs Interlocked. A machine with several cores may run them in parallel.',
    },
    code: `var finishedSteps = 0;

var threadA = new Thread(() => Cook("A"));
var threadB = new Thread(() => Cook("B"));
var threadC = new Thread(() => Cook("C"));

threadA.Start();
threadB.Start();
threadC.Start();

threadA.Join();
threadB.Join();
threadC.Join();
Console.WriteLine(finishedSteps); // 12

void Cook(string dish)
{
    for (var step = 1; step <= 4; step++)
    {
        Console.WriteLine($"{dish}{step}");
        Interlocked.Increment(ref finishedSteps);
        Thread.Sleep(100);
    }
}`,
  },
  {
    title: 'Parallelism',
    definition: {
      vi: 'Nhiều việc thực sự chạy cùng một thời điểm, nên cần nhiều CPU core. Có chạy song song thật hay không là do phần cứng và hệ điều hành quyết định.',
      en: 'Several tasks really run at the same moment, so it needs several CPU cores. The hardware and the operating system decide whether that really happens.',
    },
    example: {
      vi: 'Ba đầu bếp, mỗi người nấu một món.',
      en: 'Three cooks, each making one dish.',
    },
    scenarioId: 'parallel',
    tools: ['Parallel.For', 'Parallel.ForEach', 'PLINQ (AsParallel)', 'Task.Run'],
    codeNote: {
      vi: 'Parallel.ForEach chia các ảnh cho nhiều core. Chỉ đáng dùng khi mỗi việc đủ nặng, vì chia việc cũng tốn chi phí.',
      en: 'Parallel.ForEach spreads the images over several cores. It only pays off when each item is heavy enough, because splitting the work has a cost too.',
    },
    code: `string[] imagePaths = Directory.GetFiles("photos", "*.jpg");

Parallel.ForEach(imagePaths, imagePath =>
{
    ResizeImage(imagePath);
});`,
  },
  {
    title: 'Asynchronous',
    definition: {
      vi: 'Bắt đầu một việc rồi không đứng chờ nó xong, mà quay lại khi có kết quả. Đây là kiểu lập trình không block thread, và không đồng nghĩa với đa luồng.',
      en: 'Start something, do not stand and wait for it, and come back when the result is ready. It is a way of programming without blocking a thread, and it does not mean multithreading.',
    },
    example: {
      vi: 'Cắm nồi cơm rồi đi làm việc khác, cơm chín thì quay lại.',
      en: 'Switch on the rice cooker, do something else, and come back when the rice is done.',
    },
    scenarioId: 'asynchronous',
    tools: ['async / await', 'Task', 'ValueTask', 'IAsyncEnumerable<T>'],
    codeNote: {
      vi: 'Cả ba request được gửi đi trước, rồi mới await chung. Trong lúc chờ mạng, không có thread nào bị giữ lại.',
      en: 'All three requests are sent first and awaited together. No thread is held while they wait for the network.',
    },
    code: `Task<string> userTask = httpClient.GetStringAsync("/api/user");
Task<string> ordersTask = httpClient.GetStringAsync("/api/orders");
Task<string> weatherTask = httpClient.GetStringAsync("/api/weather");

string[] responses = await Task.WhenAll(userTask, ordersTask, weatherTask);`,
  },
]
