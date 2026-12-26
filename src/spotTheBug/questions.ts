import type { Lang } from '../i18n.ts'

export interface Question {
  id: string
  title: string
  prompt: Record<Lang, string>
  context: Record<Lang, string[]>
  language: string
  code: string
}

// The bugs in the code are the exercise: do not fix them or point them out here.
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
]
