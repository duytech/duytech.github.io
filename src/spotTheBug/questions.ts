import type { Lang } from '../i18n.ts'

interface DesignPoint {
  description: string
  steps?: string[]
}

interface AnswerProblem {
  title: string
  consequence: string
  fix: string
  fixSteps?: string[]
}

interface Answer {
  problems: AnswerProblem[]
  priority: string
}

export interface Question {
  id: string
  title: string
  prompt: Record<Lang, string>
  context: Record<Lang, string[]>
  design?: Record<Lang, DesignPoint[]>
  hints?: Record<Lang, string[]>
  answer?: Record<Lang, Answer>
  language: string
  code: string | Record<Lang, string>
}

// The bugs in the code and designs are the exercise: do not fix them, and explain them only in `answer`.
export const questions: Question[] = [
  {
    id: 'order-service',
    title: 'OrderService (C#)',
    prompt: {
      vi: 'Đoạn C# này compile được nhưng có ít nhất 7 lỗi, từ dễ đến khó:',
      en: 'This C# code compiles but has at least 7 bugs, from easy to hard:',
    },
    context: {
      vi: [
        'ASP.NET Core và EF Core, không bật lazy loading',
        'OrderService và AppDbContext đăng ký Scoped',
        'Nhiều request chạy cùng lúc',
      ],
      en: [
        'ASP.NET Core and EF Core, lazy loading is off',
        'OrderService and AppDbContext are registered as Scoped',
        'Many requests run at the same time',
        'DiscountRate: 0.1 means 10% off',
        'page starts at 1',
      ],
    },
    language: 'csharp',
    code: `public class OrderService
{
    private static readonly Dictionary<int, decimal> _discountCache = new();
    private readonly AppDbContext _db;

    public OrderService(AppDbContext db) => _db = db;

    // DiscountRate: 0.1 = giảm 10%
    public async Task<decimal> GetDiscountAsync(int customerId)
    {
        if (_discountCache.ContainsKey(customerId))
            return _discountCache[customerId];

        var rate = await _db.Customers
            .Where(c => c.Id == customerId)
            .Select(c => c.DiscountRate)
            .FirstOrDefaultAsync();

        _discountCache[customerId] = rate;
        return rate;
    }

    // page bắt đầu từ 1
    public async Task<List<Order>> GetPaidOrdersAsync(int page, int size)
    {
        return await _db.Orders
            .Where(o => o.Status == OrderStatus.Paid)
            .Skip(page * size)
            .Take(size)
            .ToListAsync();
    }

    public async Task<decimal> CheckoutAsync(int orderId)
    {
        var order = await _db.Orders
            .FirstOrDefaultAsync(o => o.Id == orderId);

        var total = order.Items.Sum(i => i.Price * i.Quantity);
        var rate = GetDiscountAsync(order.CustomerId).Result;

        total -= total * rate;

        order.Total = total;
        order.Status = OrderStatus.Paid;
        _db.SaveChangesAsync();

        return total;
    }
}`,
  },
  {
    id: 'report-worker',
    title: 'ReportWorker (C#)',
    prompt: {
      vi: 'Bài này kết hợp async/concurrency và EF Core performance. Code compile được nhưng có ít nhất 8 lỗi:',
      en: 'This one combines async/concurrency and EF Core performance. The code compiles but has at least 8 bugs:',
    },
    context: {
      vi: [
        '.NET 8, EF Core, SQL Server',
        'AppDbContext đăng ký bằng AddDbContext với cấu hình mặc định',
        '50.000 khách hàng, 5 triệu đơn hàng',
        'CreatedAt lưu theo giờ UTC, server chạy giờ Việt Nam',
        'Client "report" đã cấu hình BaseAddress đúng',
        'Các lỗi chia thành 3 nhóm: vòng đời service và worker, concurrency, truy vấn dữ liệu.',
      ],
      en: [
        '.NET 8, EF Core, SQL Server',
        'AppDbContext is registered with AddDbContext and the default configuration',
        '50,000 customers, 5 million orders',
        'CreatedAt is stored in UTC, the server runs on Vietnam time',
        'The "report" client has the correct BaseAddress',
        'The bugs fall into 3 groups: service and worker lifetime, concurrency, data queries.',
      ],
    },
    language: 'csharp',
    code: `// Program.cs: builder.Services.AddHostedService<ReportWorker>();

public class ReportWorker : BackgroundService
{
    private readonly AppDbContext _db;
    private readonly IHttpClientFactory _httpFactory;

    public ReportWorker(AppDbContext db, IHttpClientFactory httpFactory)
    {
        _db = db;
        _httpFactory = httpFactory;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            var reports = await BuildReportsAsync(DateTime.Today);

            var client = _httpFactory.CreateClient("report");
            await client.PostAsJsonAsync("/daily-reports", reports);

            await Task.Delay(TimeSpan.FromHours(1));
        }
    }

    private async Task<List<CustomerReport>> BuildReportsAsync(DateTime day)
    {
        var customers = await _db.Customers.ToListAsync();
        var reports = new List<CustomerReport>();

        var tasks = customers.Select(async c =>
        {
            var orders = await _db.Orders
                .Where(o => o.CustomerId == c.Id)
                .ToListAsync();

            var total = orders
                .Where(o => o.CreatedAt.Date == day)
                .Sum(o => o.Total);

            reports.Add(new CustomerReport(c.Id, c.Name, total));
        });

        await Task.WhenAll(tasks);
        return reports;
    }
}

public record CustomerReport(int CustomerId, string Name, decimal Total);`,
  },
  {
    id: 'email-worker',
    title: 'EmailWorker (C#)',
    prompt: {
      vi: 'API đăng ký tài khoản đẩy email vào hàng đợi, worker gửi nền, tối đa 5 email cùng lúc. Code compile được nhưng có ít nhất 6 lỗi:',
      en: 'The sign-up API puts emails in a queue and a background worker sends them, at most 5 at the same time. The code compiles but has at least 6 bugs:',
    },
    context: {
      vi: [
        '.NET 8, nhiều request gọi queue.Enqueue(...) cùng lúc',
        'SmtpEmailSender được tiêm AppDbContext để lưu lịch sử gửi',
        'SMTP server thỉnh thoảng lỗi',
      ],
      en: [
        '.NET 8, many requests call queue.Enqueue(...) at the same time',
        'SmtpEmailSender gets AppDbContext injected to save the sending history',
        'The SMTP server fails from time to time',
      ],
    },
    hints: {
      vi: [
        'Object nào đang bị nhiều thread cùng sửa?',
        'Hàng đợi rỗng thì vòng while làm gì, CPU ra sao?',
        'Gửi lỗi 5 lần thì _limit còn mấy chỗ?',
        'Câu thêm điểm, dạng system design hay gặp ở vòng senior: app restart khi hàng đợi còn 200 email thì sao, và bạn thiết kế lại thế nào? Gợi ý: hàng đợi này đang nằm ở đâu?',
      ],
      en: [
        'Which object is being changed by many threads at once?',
        'What does the while loop do when the queue is empty, and what happens to the CPU?',
        'After 5 failed sends, how many slots does _limit have left?',
        'Bonus, a system design question common in senior interviews: what happens if the app restarts with 200 emails still in the queue, and how would you redesign it? Hint: where does this queue live?',
      ],
    },
    language: 'csharp',
    code: `// Program.cs
builder.Services.AddSingleton<EmailQueue>();
builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();
builder.Services.AddHostedService<EmailWorker>();

public record EmailJob(string To, string Subject, string Body);

public class EmailQueue
{
    private readonly Queue<EmailJob> _jobs = new();
    public int SentCount;

    public void Enqueue(EmailJob job) => _jobs.Enqueue(job);
    public bool TryDequeue(out EmailJob? job) => _jobs.TryDequeue(out job);
}

public class EmailWorker(EmailQueue queue, IEmailSender sender) : BackgroundService
{
    private readonly SemaphoreSlim _limit = new(5);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            if (!queue.TryDequeue(out var job))
                continue;

            await _limit.WaitAsync(stoppingToken);
            _ = SendAsync(job!);
        }
    }

    private async Task SendAsync(EmailJob job)
    {
        await sender.SendAsync(job.To, job.Subject, job.Body);
        queue.SentCount++;
        _limit.Release();
    }
}`,
  },
  {
    id: 'flash-sale-design',
    title: 'Flash sale (System design)',
    prompt: {
      vi: 'Đây là hệ thống bán hàng có ít nhất 8 vấn đề. Bạn đóng vai senior đang review thiết kế này. Với mỗi vấn đề, bạn nêu 3 ý ngắn: sai ở đâu, hậu quả thực tế (ví dụ khách bị gì, công ty mất gì) và cách sửa.',
      en: 'This sales system has at least 8 problems. You are the senior engineer reviewing the design. For each problem, give 3 short points: what is wrong, the real consequence (for example what happens to the customer, what the company loses) and how to fix it.',
    },
    context: {
      vi: ['Flash sale lúc 12h trưa, 10.000 người cùng mua 500 điện thoại'],
      en: ['Flash sale at 12 noon, 10,000 people trying to buy 500 phones at the same time'],
    },
    language: 'text',
    code: {
      vi: `        Khách hàng
            |
      Load Balancer
     (round-robin)
            |
     API x 4 server
      |     |     |
      |     |     +--> Cổng thanh toán
      |     |
      |     +--> RabbitMQ --> Kho vận
      |
  SQL Server (1 máy)
      |
  Báo cáo doanh thu`,
      en: `        Customers
            |
      Load Balancer
     (round-robin)
            |
     API x 4 servers
      |     |     |
      |     |     +--> Payment gateway
      |     |
      |     +--> RabbitMQ --> Warehouse
      |
  SQL Server (1 machine)
      |
  Revenue report`,
    },
    design: {
      vi: [
        { description: 'Giỏ hàng lưu trong RAM của từng API server.' },
        { description: 'Ảnh sản phẩm admin upload được lưu vào ổ đĩa của server nhận request.' },
        { description: 'Thông tin sản phẩm, gồm cả số tồn kho, được cache bằng IMemoryCache trong 10 phút.' },
        {
          description: 'Khi khách bấm "Đặt hàng", API làm lần lượt trong một request:',
          steps: [
            'Đọc tồn kho, nếu lớn hơn 0 thì đi tiếp',
            'Gọi cổng thanh toán, mất 2–5 giây',
            'Trừ tồn kho và lưu đơn vào SQL Server',
            'Gửi message sang RabbitMQ cho kho vận',
            'Gửi email xác nhận, rồi mới trả kết quả',
          ],
        },
        { description: 'Gọi thanh toán bị timeout thì tự động thử lại 3 lần.' },
        { description: 'Service kho vận xác nhận (ack) message ngay khi nhận, rồi mới xử lý.' },
        { description: 'Phòng kế toán chạy báo cáo doanh thu cả năm trực tiếp trên SQL Server này, bất kỳ lúc nào.' },
      ],
      en: [
        { description: 'The shopping cart is kept in the RAM of each API server.' },
        { description: 'Product images uploaded by admins are saved to the disk of the server that gets the request.' },
        { description: 'Product information, including the stock count, is cached with IMemoryCache for 10 minutes.' },
        {
          description: 'When the customer clicks "Place order", the API does these steps in order, in one request:',
          steps: [
            'Read the stock count, and continue if it is greater than 0',
            'Call the payment gateway, which takes 2–5 seconds',
            'Reduce the stock count and save the order to SQL Server',
            'Send a message to RabbitMQ for the warehouse',
            'Send the confirmation email, and only then return the result',
          ],
        },
        { description: 'When the payment call times out, it is retried automatically 3 times.' },
        { description: 'The warehouse service acknowledges (acks) a message as soon as it arrives, and only then processes it.' },
        { description: 'The accounting team runs the full-year revenue report directly on this SQL Server, at any time.' },
      ],
    },
    hints: {
      vi: [
        'Request thứ hai của khách rơi vào server khác thì sao?',
        'Còn 1 điện thoại, 100 người cùng bấm mua thì sao?',
        'App chết giữa hai bước bất kỳ trong mục 4 thì dữ liệu ra sao?',
        'Máy nào hỏng thì cả hệ thống dừng?',
        'Câu thêm điểm: nếu chỉ được sửa 2 thứ trước giờ flash sale, bạn chọn gì và vì sao? Người phỏng vấn senior rất thích hỏi về cách ưu tiên.',
      ],
      en: [
        'What if the customer\'s second request goes to a different server?',
        'What if 1 phone is left and 100 people click buy at the same time?',
        'What state is the data in if the app dies between any two steps of item 4?',
        'Which machine stops the whole system when it fails?',
        'Bonus: if you could fix only 2 things before the flash sale starts, which would you choose and why? Senior interviewers love to ask how you prioritize.',
      ],
    },
    answer: {
      vi: {
        problems: [
          {
            title: 'Giỏ hàng trong RAM của từng server',
            consequence: 'request sau rơi vào server khác thì giỏ trống, restart là mất hết.',
            fix: 'lưu vào database hoặc Redis.',
          },
          {
            title: 'Ảnh lưu ở ổ đĩa từng server',
            consequence: 'server khác không có file, ảnh lúc hiện lúc không.',
            fix: 'lưu file trên S3, database chỉ giữ đường dẫn.',
          },
          {
            title: 'Tồn kho cache 10 phút',
            consequence: 'hết hàng vẫn hiện còn, mỗi server hiện một số khác nhau.',
            fix: 'chỉ cache tên, mô tả. Quyết định còn hàng dựa vào database.',
          },
          {
            title: 'Đặt hàng làm mọi thứ trong một request',
            consequence: 'bán quá số lượng, khách chờ lâu, app chết giữa chừng thì đã trừ tiền mà không có đơn.',
            fix: 'tách thành các bước:',
            fixSteps: [
              'Transaction 1: trừ kho bằng UPDATE ... WHERE Stock >= qty, tạo đơn Pending.',
              'Gọi thanh toán, nằm ngoài transaction.',
              'Transaction 2: đổi đơn sang Paid, lưu message kho vận và email vào outbox.',
              'Job nền gửi message và email.',
              'Thanh toán lỗi hoặc đơn hết hạn: hủy đơn, cộng lại kho (Saga). Trước khi hủy đơn hết hạn, hỏi lại cổng thanh toán; nếu đã trừ tiền thì chuyển đơn sang Paid.',
            ],
          },
          {
            title: 'Timeout thanh toán thì retry 3 lần',
            consequence: 'khách có thể bị trừ tiền nhiều lần.',
            fix: 'chỉ retry khi có idempotency key. Nếu không, hỏi lại trạng thái giao dịch hoặc chờ webhook.',
          },
          {
            title: 'Kho vận ack trước khi xử lý',
            consequence: 'service chết là mất message, khách trả tiền mà không được giao hàng.',
            fix: 'xử lý xong mới ack, và chống xử lý trùng theo orderId.',
          },
          {
            title: 'Báo cáo chạy trên database bán hàng',
            consequence: 'query nặng làm chậm hoặc khóa việc đặt hàng.',
            fix: 'chạy nền trên read replica, xong thì gửi email.',
          },
          {
            title: 'Chỉ có một SQL Server',
            consequence: 'máy hỏng là cả hệ thống dừng.',
            fix: 'Always On với failover tự động, vẫn giữ backup để cứu dữ liệu xóa nhầm. Load balancer và RabbitMQ cũng cần nhiều node.',
          },
        ],
        priority: 'Chọn trừ kho có điều kiện (mục 4) và tắt retry thanh toán (mục 5): rất dễ xảy ra khi tải cao, liên quan đến tiền, và sửa nhỏ nên kịp test. Ngoài ra, nhắn kế toán không chạy báo cáo trong giờ sale, vì việc này không cần sửa code.',
      },
      en: {
        problems: [
          {
            title: 'The cart is in the RAM of each server',
            consequence: 'if the next request goes to another server, the cart is empty, and a restart loses everything.',
            fix: 'store it in the database or Redis.',
          },
          {
            title: 'Images are on the disk of each server',
            consequence: 'the other servers do not have the file, so the image shows only some of the time.',
            fix: 'store the files on S3 and keep only the path in the database.',
          },
          {
            title: 'The stock count is cached for 10 minutes',
            consequence: 'sold-out products still show as available, and each server shows a different number.',
            fix: 'cache only the name and description. Use the database to decide whether the product is in stock.',
          },
          {
            title: 'Placing an order does everything in one request',
            consequence: 'more phones are sold than exist, customers wait a long time, and if the app dies halfway the customer is charged but has no order.',
            fix: 'split it into steps:',
            fixSteps: [
              'Transaction 1: reduce the stock with UPDATE ... WHERE Stock >= qty and create a Pending order.',
              'Call the payment gateway, outside any transaction.',
              'Transaction 2: change the order to Paid and save the warehouse message and the email to the outbox.',
              'A background job sends the message and the email.',
              'If the payment fails or the order expires: cancel the order and put the stock back (Saga). Before cancelling an expired order, check with the payment gateway; if the customer was charged, change the order to Paid.',
            ],
          },
          {
            title: 'A payment timeout is retried 3 times',
            consequence: 'the customer may be charged several times.',
            fix: 'retry only with an idempotency key. Without one, check the transaction status or wait for the webhook.',
          },
          {
            title: 'The warehouse acks before processing',
            consequence: 'if the service dies, the message is lost: the customer paid but nothing is delivered.',
            fix: 'ack only after processing, and use orderId to avoid processing the same order twice.',
          },
          {
            title: 'The report runs on the sales database',
            consequence: 'heavy queries slow down or block orders.',
            fix: 'run it in the background on a read replica and email the result when it is done.',
          },
          {
            title: 'There is only one SQL Server',
            consequence: 'if that machine fails, the whole system stops.',
            fix: 'use Always On with automatic failover, and still keep backups to recover data deleted by mistake. The load balancer and RabbitMQ need several nodes too.',
          },
        ],
        priority: 'Choose the conditional stock update (item 4) and turning off payment retries (item 5): both problems are very likely under high load, both involve money, and the fixes are small enough to test in time. Also ask the accounting team not to run the report during the sale, because that needs no code change.',
      },
    },
  },
]
