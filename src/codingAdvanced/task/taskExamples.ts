import type { Lang } from '../../i18n.ts'

export interface TaskExample {
  id: string
  title: Record<Lang, string>
  explanation: Record<Lang, string>
  code: string
  codeNote: Record<Lang, string>
}

export const taskExamples: TaskExample[] = [
  {
    id: 'result',
    title: { vi: 'Chạy một việc và lấy kết quả', en: 'Run some work and get the result' },
    explanation: {
      vi: 'Task.Run đưa việc tính toán sang một thread trong thread pool. Task<long> là task sẽ trả về một số long. await chờ task xong rồi lấy kết quả ra, mà không giữ thread lại trong lúc chờ.',
      en: 'Task.Run moves a calculation to a thread in the thread pool. Task<long> is a task that will return a long. await waits for the task and takes out its result, without holding a thread while it waits.',
    },
    code: `Task<long> sumTask = Task.Run(SumBelowOneMillion);
Console.WriteLine("The code goes on while the task runs");

long sum = await sumTask;
Console.WriteLine(sum); // 499999500000

long SumBelowOneMillion()
{
    long total = 0;
    for (var number = 0; number < 1_000_000; number++)
    {
        total += number;
    }

    return total;
}`,
    codeNote: {
      vi: 'Task bắt đầu chạy ngay ở dòng Task.Run, không phải đợi tới await. Nhờ vậy, code phía sau vẫn chạy tiếp trong lúc task đang tính.',
      en: 'The task starts at the Task.Run line, not at await. That is why the code after it goes on while the task is calculating.',
    },
  },
  {
    id: 'several',
    title: { vi: 'Chờ nhiều task cùng lúc', en: 'Wait for several tasks at once' },
    explanation: {
      vi: 'Với việc chờ I/O như gọi API hay database, không cần Task.Run. Hàm async tự trả về một task. Bắt đầu tất cả trước, rồi chờ chung bằng Task.WhenAll.',
      en: 'Work that waits for I/O, such as calling an API or a database, does not need Task.Run. An async method returns a task by itself. Start all of them first, then wait for them together with Task.WhenAll.',
    },
    code: `using System.Diagnostics;

var stopwatch = Stopwatch.StartNew();

Task<string> userTask = LoadAsync("user");
Task<string> ordersTask = LoadAsync("orders");
Task<string> weatherTask = LoadAsync("weather");

string[] results = await Task.WhenAll(userTask, ordersTask, weatherTask);
Console.WriteLine(string.Join(", ", results)); // user, orders, weather
Console.WriteLine($"{stopwatch.Elapsed.TotalSeconds:F0} s"); // 1 s

async Task<string> LoadAsync(string name)
{
    await Task.Delay(1000); // Stands in for a slow API call
    return name;
}`,
    codeNote: {
      vi: 'Ba việc, mỗi việc 1 giây, nhưng tổng chỉ khoảng 1 giây vì chúng chờ cùng lúc. Nếu viết await LoadAsync("user") rồi mới gọi việc tiếp theo thì mất khoảng 3 giây. Kết quả luôn theo thứ tự truyền vào, không theo thứ tự xong trước.',
      en: 'Three pieces of work of 1 second each take only about 1 second in total, because they wait at the same time. Writing await LoadAsync("user") before starting the next one takes about 3 seconds. The results are always in the order you passed the tasks, not the order they finished.',
    },
  },
  {
    id: 'exception',
    title: { vi: 'Khi task bị lỗi', en: 'When a task fails' },
    explanation: {
      vi: 'Exception trong task được giữ lại trong task đó, và được ném ra ở dòng await. Vì vậy, đặt try/catch quanh await.',
      en: 'An exception inside a task is kept in that task and thrown at the await line. So put the try/catch around await.',
    },
    code: `Task paymentTask = Task.Run(Pay);

try
{
    await paymentTask;
}
catch (InvalidOperationException exception)
{
    Console.WriteLine(exception.Message); // Card declined
}

Console.WriteLine(paymentTask.Status); // Faulted

void Pay()
{
    throw new InvalidOperationException("Card declined");
}`,
    codeNote: {
      vi: 'Khác với Thread, exception trong task không làm dừng cả process. Mặt trái là nếu quên await, lỗi bị bỏ qua mà không ai biết.',
      en: 'Unlike with a Thread, an exception in a task does not stop the whole process. The downside is that if you forget await, the error goes unnoticed.',
    },
  },
  {
    id: 'cancellation',
    title: { vi: 'Hủy một task', en: 'Cancel a task' },
    explanation: {
      vi: 'Không thể ép một task dừng từ bên ngoài. Task phải nhận một CancellationToken và tự dừng khi được yêu cầu.',
      en: 'You cannot force a task to stop from outside. The task has to accept a CancellationToken and stop by itself when asked.',
    },
    code: `using var cancellationSource = new CancellationTokenSource();
cancellationSource.CancelAfter(1000);

Task countingTask = CountAsync(cancellationSource.Token);

try
{
    await countingTask;
}
catch (OperationCanceledException)
{
    Console.WriteLine("Stopped after 1 second");
}

Console.WriteLine(countingTask.Status); // Canceled

async Task CountAsync(CancellationToken cancellationToken)
{
    for (var count = 1; count <= 100; count++)
    {
        await Task.Delay(300, cancellationToken);
        Console.WriteLine(count); // 1, 2, 3
    }
}`,
    codeNote: {
      vi: 'Task.Delay nhận token nên dừng ngay khi hết 1 giây. Với vòng lặp tính toán không có await, gọi cancellationToken.ThrowIfCancellationRequested() trong mỗi vòng.',
      en: 'Task.Delay receives the token, so it stops as soon as the second is over. In a calculation loop without await, call cancellationToken.ThrowIfCancellationRequested() on each pass.',
    },
  },
]
