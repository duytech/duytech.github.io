import type { Lang } from '../i18n.ts'

export interface Point {
  description: string
  steps?: string[]
}

interface AnswerProblem {
  title: string
  consequence: string
  fix: string
  fixSteps?: string[]
  notes?: Point[]
}

interface AnswerExample {
  title: string
  introduction: string
  code: string
  notes: string[]
}

interface Answer {
  problems: AnswerProblem[]
  example: AnswerExample
  priority: string
}

const FULL_STACK = 'Full stack'
const SYSTEM_DESIGN = 'System design'

// In the order the list page shows them. The names are the same in both languages.
export const questionGroups = ['Backend', 'Frontend', FULL_STACK, 'DevOps', SYSTEM_DESIGN] as const

export interface Question {
  id: string
  group: (typeof questionGroups)[number]
  title: string
  prompt: Record<Lang, string>
  context: Record<Lang, string[]>
  design?: Record<Lang, Point[]>
  hints?: Record<Lang, string[]>
  answer?: Record<Lang, Answer>
  /** The API side of a full stack question, shown above `code`. */
  csharpCode?: string
  language: string
  code: string | Record<Lang, string>
}

const REACT_CONTEXT = 'React 19, function component'

// The bugs in the code and designs are the exercise: do not fix them, and explain them only in `answer`.
export const questions: Question[] = [
  {
    id: 'order-service',
    group: 'Backend',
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
    group: 'Backend',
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
    group: 'Backend',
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
    id: 'product-catalog',
    group: 'Backend',
    title: 'ProductCatalog (C#, Redis)',
    prompt: {
      vi: 'Bài này về caching. Class này lưu dữ liệu sản phẩm vào Redis để trang bán hàng chạy nhanh hơn. Code compile được nhưng có ít nhất 8 lỗi. Với mỗi lỗi, hãy tìm dòng gây lỗi, giải thích vì sao và nêu cách sửa:',
      en: 'This one is about caching. This class keeps product data in Redis to make the shop faster. The code compiles but has at least 8 bugs. For each bug, find the line that causes it, explain why, and say how to fix it:',
    },
    context: {
      vi: [
        'ASP.NET Core và EF Core, SQL Server, một Redis dùng chung cho 4 server',
        'Mỗi khách có DiscountRate riêng: 0.1 nghĩa là giảm 10%',
        'Sau khi cửa hàng gọi ChangePriceAsync, khách phải thấy giá mới ngay ở mọi trang',
        'Mỗi đêm, một job khác cập nhật giá thẳng vào database. Giá này được phép hiện chậm tối đa 10 phút',
        'Truy vấn sản phẩm bán chạy mất 3 giây, trang chủ có 1.000 request mỗi giây',
        'Khách được tìm với từ khóa bất kỳ',
      ],
      en: [
        'ASP.NET Core and EF Core, SQL Server, one Redis shared by 4 servers',
        'Each customer has their own DiscountRate: 0.1 means 10% off',
        'After the shop calls ChangePriceAsync, customers must see the new price on every page right away',
        'Every night another job updates prices directly in the database. These prices may show up at most 10 minutes late',
        'The best sellers query takes 3 seconds, and the home page gets 1,000 requests per second',
        'Customers can search for any keyword',
      ],
    },
    hints: {
      vi: [
        'Khách thường mở một sản phẩm ngay sau khách VIP, vì sao lại thấy giá của khách VIP?',
        'Một khách mở sản phẩm đúng lúc cửa hàng đang đổi giá, vì sao sau đó mọi người vẫn thấy giá cũ?',
        'Cửa hàng đổi giá, trang chi tiết đã đúng, vì sao trang chủ vẫn hiện giá cũ?',
        'Job ban đêm đổi giá lúc 2 giờ. Đến trưa, vì sao sản phẩm ít người xem có giá đúng, còn sản phẩm đông người xem nhất vẫn giữ giá cũ?',
        'Số sản phẩm không tăng, vì sao bộ nhớ của Redis cứ đầy dần?',
        'Vì sao cứ mỗi giờ một lần, database lại quá tải trong vài giây?',
        '100 người xem một sản phẩm cùng lúc, vì sao số lượt xem chỉ tăng vài lượt?',
        'Redis bị sập, database vẫn chạy tốt, vì sao cả trang bán hàng cũng dừng?',
      ],
      en: [
        'A normal customer opens a product right after a VIP customer. Why do they see the VIP price?',
        'A customer opens a product just as the shop changes its price. Why does everyone still see the old price afterwards?',
        'The shop changes a price and the details page is right. Why does the home page still show the old price?',
        'The night job changes prices at 2:00. At noon, why is the price right for a product few people open, but still old for the most popular one?',
        'The number of products does not grow. Why does the memory of Redis slowly fill up?',
        'Why is the database overloaded for a few seconds once every hour?',
        '100 people open a product at the same time. Why does the view count go up by only a few?',
        'Redis is down but the database is fine. Why does the whole shop stop too?',
      ],
    },
    language: 'csharp',
    code: `// Program.cs
builder.Services.AddDbContext<ShopDbContext>(options => options.UseSqlServer(shopConnectionString));
builder.Services.AddStackExchangeRedisCache(options => options.Configuration = redisConnectionString);
builder.Services.AddScoped<ProductCatalog>();

public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public decimal Price { get; set; }
    public int SoldCount { get; set; }
}

public class Customer
{
    public int Id { get; set; }
    public decimal DiscountRate { get; set; }
}

public class ShopDbContext(DbContextOptions<ShopDbContext> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Customer> Customers => Set<Customer>();
}

public record ProductDetails(int Id, string Name, decimal PriceForCustomer);
public record ProductSummary(int Id, string Name, decimal Price);

public class ProductCatalog(ShopDbContext database, IDistributedCache cache)
{
    private const string BestSellersKey = "best-sellers";

    public async Task<ProductDetails?> GetProductAsync(int productId, int customerId)
    {
        var cacheKey = $"product:{productId}";
        var cachedJson = await cache.GetStringAsync(cacheKey);
        if (cachedJson is not null)
        {
            return JsonSerializer.Deserialize<ProductDetails>(cachedJson);
        }

        var product = await database.Products
            .AsNoTracking()
            .SingleOrDefaultAsync(candidate => candidate.Id == productId);
        if (product is null)
        {
            return null;
        }

        var customer = await database.Customers.SingleAsync(candidate => candidate.Id == customerId);
        var discount = product.Price * customer.DiscountRate;
        var details = new ProductDetails(product.Id, product.Name, product.Price - discount);

        var cacheOptions = new DistributedCacheEntryOptions
        {
            SlidingExpiration = TimeSpan.FromMinutes(10)
        };
        var detailsJson = JsonSerializer.Serialize(details);
        await cache.SetStringAsync(cacheKey, detailsJson, cacheOptions);
        return details;
    }

    public async Task<List<ProductSummary>> GetBestSellersAsync()
    {
        var cachedJson = await cache.GetStringAsync(BestSellersKey);
        if (cachedJson is not null)
        {
            return JsonSerializer.Deserialize<List<ProductSummary>>(cachedJson)!;
        }

        var bestSellers = await database.Products
            .OrderByDescending(product => product.SoldCount)
            .Take(20)
            .Select(product => new ProductSummary(product.Id, product.Name, product.Price))
            .ToListAsync();

        var cacheOptions = new DistributedCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(1)
        };
        var bestSellersJson = JsonSerializer.Serialize(bestSellers);
        await cache.SetStringAsync(BestSellersKey, bestSellersJson, cacheOptions);
        return bestSellers;
    }

    public async Task<List<int>> SearchProductIdsAsync(string keyword)
    {
        var cacheKey = $"search:{keyword}";
        var cachedJson = await cache.GetStringAsync(cacheKey);
        if (cachedJson is not null)
        {
            return JsonSerializer.Deserialize<List<int>>(cachedJson)!;
        }

        var productIds = await database.Products
            .Where(product => product.Name.Contains(keyword))
            .OrderBy(product => product.Id)
            .Take(50)
            .Select(product => product.Id)
            .ToListAsync();

        var productIdsJson = JsonSerializer.Serialize(productIds);
        await cache.SetStringAsync(cacheKey, productIdsJson);
        return productIds;
    }

    public async Task ChangePriceAsync(int productId, decimal newPrice)
    {
        await cache.RemoveAsync($"product:{productId}");

        var product = await database.Products.SingleAsync(candidate => candidate.Id == productId);
        product.Price = newPrice;
        await database.SaveChangesAsync();
    }

    public async Task<int> CountViewAsync(int productId)
    {
        var cacheKey = $"views:{productId}";
        var savedCount = await cache.GetStringAsync(cacheKey);
        var viewCount = savedCount is null ? 1 : int.Parse(savedCount) + 1;

        var cacheOptions = new DistributedCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = TimeSpan.FromDays(1)
        };
        await cache.SetStringAsync(cacheKey, viewCount.ToString(), cacheOptions);
        return viewCount;
    }
}`,
  },
  {
    id: 'photo-importer',
    group: 'Backend',
    title: 'PhotoImporter (C#, Thread + Task)',
    prompt: {
      vi: 'Class này nhập ảnh bằng cả Thread và Task. Code compile được nhưng có ít nhất 8 lỗi, có lỗi chỉ thỉnh thoảng mới xảy ra. Với mỗi lỗi, hãy tìm dòng gây lỗi, giải thích vì sao và nêu cách sửa:',
      en: 'This class imports photos with both threads and tasks. The code compiles but has at least 8 bugs, and some of them happen only from time to time. For each bug, find the line that causes it, explain why, and say how to fix it:',
    },
    context: {
      vi: [
        'App console .NET, máy có 8 nhân CPU, mỗi lần nhập hàng nghìn ảnh',
        'Các hàm public có thể được gọi từ nhiều thread cùng lúc',
        'IPhotoTools an toàn khi nhiều thread cùng gọi, và dừng lại khi cancellationToken bị hủy',
        'Tải và upload thỉnh thoảng bị lỗi mạng',
        'OnPhotoAdded được gọi mỗi khi có ảnh mới trong thư mục',
      ],
      en: [
        '.NET console app on a machine with 8 CPU cores, thousands of photos per import',
        'The public methods can be called from many threads at the same time',
        'IPhotoTools is safe to call from many threads, and stops when cancellationToken is cancelled',
        'Downloads and uploads sometimes fail because of the network',
        'OnPhotoAdded is called each time a new photo appears in the folder',
      ],
    },
    hints: {
      vi: [
        'Vì sao có ảnh được resize nhiều lần, có ảnh không được resize lần nào?',
        'Đã resize xong 100000 ảnh, vì sao FinishedCount lại nhỏ hơn 100000?',
        'Cả hai hàm đều có lock, vì sao GetFailedReport vẫn báo "Collection was modified"?',
        'Đã gọi Stop, vì sao bản Release vẫn chạy mãi trong WaitForStop, còn bản Debug thì dừng?',
        'ImportAll đã chạy xong, vì sao chưa có ảnh nào được lưu?',
        'Đã báo hết giờ, vì sao ảnh vẫn tiếp tục được tải?',
        'Một ảnh mới bị lỗi mạng, vì sao cả app bị tắt?',
        '3 ảnh upload lỗi, vì sao báo cáo chỉ ghi 1 lỗi?',
      ],
      en: [
        'Why are some photos resized several times and others not at all?',
        '100000 photos were resized. Why is FinishedCount less than 100000?',
        'Both methods use a lock. Why does GetFailedReport still throw "Collection was modified"?',
        'Stop was called. Why does the Release build stay in WaitForStop forever, while the Debug build stops?',
        'ImportAll has finished. Why is no photo saved yet?',
        'The timeout was reported. Why is the photo still downloading?',
        'One new photo has a network error. Why does the whole app shut down?',
        '3 photos fail to upload. Why does the report show only 1 error?',
      ],
    },
    language: 'csharp',
    code: `public interface IPhotoTools
{
    void Resize(string photoPath);
    Task<byte[]> DownloadAsync(string photoUrl, CancellationToken cancellationToken);
    Task SaveAsync(string photoUrl, byte[] content);
    Task UploadAsync(string photoPath);
}

public class PhotoImporter(IPhotoTools photoTools)
{
    private const int WorkerCount = 4;
    private static readonly TimeSpan DownloadTimeout = TimeSpan.FromSeconds(5);

    private readonly object _addLock = new();
    private readonly object _reportLock = new();
    private readonly List<string> _failures = new();
    private int _finishedCount;
    private bool _isStopped;

    public int FinishedCount => _finishedCount;

    public void ResizeAll(string[] photoPaths)
    {
        var workers = new List<Thread>();
        for (var workerIndex = 0; workerIndex < WorkerCount; workerIndex++)
        {
            var worker = new Thread(() => ResizePart(photoPaths, workerIndex));
            worker.Start();
            workers.Add(worker);
        }

        foreach (var worker in workers)
        {
            worker.Join();
        }
    }

    private void ResizePart(string[] photoPaths, int firstIndex)
    {
        for (var i = firstIndex; i < photoPaths.Length; i += WorkerCount)
        {
            photoTools.Resize(photoPaths[i]);
            _finishedCount++;
        }
    }

    public void AddFailure(string message)
    {
        lock (_addLock)
        {
            _failures.Add(message);
        }
    }

    public string GetFailedReport()
    {
        lock (_reportLock)
        {
            var report = new StringBuilder();
            foreach (var failure in _failures)
            {
                report.AppendLine(failure);
            }

            return report.ToString();
        }
    }

    public void Stop()
    {
        _isStopped = true;
    }

    public void WaitForStop()
    {
        while (!_isStopped)
        {
        }
    }

    public void ImportAll(string[] photoUrls)
    {
        Parallel.ForEach(photoUrls, async photoUrl =>
        {
            try
            {
                var content = await DownloadWithTimeoutAsync(photoUrl);
                await photoTools.SaveAsync(photoUrl, content);
            }
            catch (Exception exception)
            {
                AddFailure(exception.Message);
            }
        });
    }

    public async Task<byte[]> DownloadWithTimeoutAsync(string photoUrl)
    {
        var downloadTask = photoTools.DownloadAsync(photoUrl, CancellationToken.None);
        var timeoutTask = Task.Delay(DownloadTimeout);

        var firstFinishedTask = await Task.WhenAny(downloadTask, timeoutTask);
        if (firstFinishedTask == timeoutTask)
        {
            throw new TimeoutException($"Downloading {photoUrl} took too long.");
        }

        return await downloadTask;
    }

    public async void OnPhotoAdded(string photoPath)
    {
        await photoTools.UploadAsync(photoPath);
    }

    public async Task UploadAllAsync(string[] photoPaths)
    {
        try
        {
            var uploadTasks = photoPaths.Select(photoTools.UploadAsync);
            await Task.WhenAll(uploadTasks);
        }
        catch (Exception exception)
        {
            AddFailure(exception.Message);
        }
    }
}`,
  },
  {
    id: 'shop-api',
    group: 'Backend',
    title: 'ShopApi (Security, ASP.NET Core)',
    prompt: {
      vi: 'Bài này về bảo mật. API bán hàng này compile được và chạy đúng với người dùng bình thường, nhưng có ít nhất 8 lỗ hổng. Với mỗi lỗ hổng, hãy tìm dòng gây lỗi, nêu kẻ tấn công làm được gì và cách sửa:',
      en: 'This one is about security. This shop API compiles and works for normal users, but has at least 8 security holes. For each one, find the line that causes it, say what an attacker can do, and how to fix it:',
    },
    context: {
      vi: [
        'ASP.NET Core và EF Core, SQL Server, frontend React gọi API bằng JWT',
        'Phần đăng nhập nằm ở service khác. Token chứa id tài khoản và Role, hết hạn sau 15 phút',
        'Ai cũng đăng ký được tài khoản Customer. Chỉ nhân viên có Role "Admin" được hoàn tiền',
        'Trang hồ sơ gọi GET api/accounts/me, cho sửa tên và email, rồi gửi lại cả object bằng PUT',
        'Thư mục manuals chứa file hướng dẫn sử dụng, khách nào cũng được tải',
      ],
      en: [
        'ASP.NET Core and EF Core, SQL Server, a React frontend calls the API with a JWT',
        'Login is in another service. The token holds the account id and Role, and expires after 15 minutes',
        'Anyone can sign up for a Customer account. Only staff with the "Admin" Role may refund an order',
        'The profile page calls GET api/accounts/me, lets the user edit the name and email, then sends the whole object back with PUT',
        'The manuals folder holds user manuals that every customer may download',
      ],
    },
    hints: {
      vi: [
        'Tôi đang xem đơn 1001 của mình, đổi số trên URL thành 1002 thì sao?',
        'Khách hàng tự gọi API hoàn tiền cho đơn của mình thì sao?',
        'Tôi tìm sản phẩm với từ khóa %\' OR 1=1 -- thì nhận được gì?',
        'Mở tab Network trong trình duyệt ở trang hồ sơ, bạn thấy gì mà lẽ ra không được thấy?',
        'Tôi thêm "role": "Admin" vào request sửa hồ sơ, rồi đăng nhập lại thì sao?',
        'Token bị lộ từ tháng trước, hôm nay còn dùng được không?',
        'Tôi tải file hướng dẫn có tên ../appsettings.json thì sao?',
        'Hoàn tiền cho một đơn không tồn tại, thông báo lỗi cho kẻ tấn công biết những gì?',
      ],
      en: [
        'I am looking at my order 1001. What if I change the number in the URL to 1002?',
        'What if a customer calls the refund API for their own order?',
        'What do I get when I search for the keyword %\' OR 1=1 -- ?',
        'Open the Network tab in the browser on the profile page. What do you see that should not be there?',
        'What if I add "role": "Admin" to the request that updates my profile, then log in again?',
        'A token leaked last month. Does it still work today?',
        'What if I download a manual named ../appsettings.json?',
        'You refund an order that does not exist. What does the error message tell an attacker?',
      ],
    },
    language: 'csharp',
    code: `// Program.cs
var builder = WebApplication.CreateBuilder(args);
var connectionString = builder.Configuration.GetConnectionString("Shop");
var signingKeyBytes = Encoding.UTF8.GetBytes(builder.Configuration["Jwt:SigningKey"]!);

builder.Services.AddControllers();
builder.Services.AddDbContext<ShopDbContext>(options => options.UseSqlServer(connectionString));
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidIssuer = "shop-login",
            ValidAudience = "shop-api",
            IssuerSigningKey = new SymmetricSecurityKey(signingKeyBytes),
            ValidateLifetime = false
        };
    });

var app = builder.Build();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();

public class Account
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string DisplayName { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = "Customer";
}

public class Order
{
    public int Id { get; set; }
    public int AccountId { get; set; }
    public string ProductName { get; set; } = "";
    public decimal Total { get; set; }
    public bool IsRefunded { get; set; }
}

public class ShopDbContext(DbContextOptions<ShopDbContext> options) : DbContext(options)
{
    public DbSet<Account> Accounts => Set<Account>();
    public DbSet<Order> Orders => Set<Order>();
}

[ApiController]
[Authorize]
[Route("api/orders")]
public class OrdersController(ShopDbContext database) : ControllerBase
{
    private int CurrentAccountId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet("{orderId:int}")]
    public async Task<ActionResult<Order>> GetOrder(int orderId)
    {
        var order = await database.Orders.FindAsync(orderId);
        if (order is null)
        {
            return NotFound();
        }

        return order;
    }

    [HttpGet("search")]
    public async Task<List<Order>> SearchMyOrders(string keyword)
    {
        var query = $"SELECT * FROM Orders WHERE AccountId = {CurrentAccountId} AND ProductName LIKE N'%{keyword}%'";
        return await database.Orders.FromSqlRaw(query).ToListAsync();
    }

    [HttpPost("{orderId:int}/refund")]
    public async Task<IActionResult> RefundOrder(int orderId)
    {
        try
        {
            var order = await database.Orders.SingleAsync(candidate => candidate.Id == orderId);
            order.IsRefunded = true;
            await database.SaveChangesAsync();
            return NoContent();
        }
        catch (Exception exception)
        {
            return StatusCode(500, exception.ToString());
        }
    }
}

[ApiController]
[Authorize]
[Route("api/accounts/me")]
public class MyAccountController(ShopDbContext database) : ControllerBase
{
    private int CurrentAccountId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<Account> GetMyAccount()
    {
        return await database.Accounts.SingleAsync(account => account.Id == CurrentAccountId);
    }

    [HttpPut]
    public async Task<IActionResult> UpdateMyAccount(Account changedAccount)
    {
        changedAccount.Id = CurrentAccountId;
        database.Accounts.Update(changedAccount);
        await database.SaveChangesAsync();
        return NoContent();
    }
}

[ApiController]
[Authorize]
[Route("api/manuals")]
public class ManualsController(IWebHostEnvironment environment) : ControllerBase
{
    [HttpGet]
    public IActionResult DownloadManual(string fileName)
    {
        var manualPath = Path.Combine(environment.ContentRootPath, "manuals", fileName);
        if (!System.IO.File.Exists(manualPath))
        {
            return NotFound();
        }

        return PhysicalFile(manualPath, "application/octet-stream", Path.GetFileName(manualPath));
    }
}`,
  },
  {
    id: 'account-api',
    group: 'Backend',
    title: 'AccountApi (Security, ASP.NET Core)',
    prompt: {
      vi: 'Bài này về bảo mật khi đăng nhập và đặt lại mật khẩu. API này compile được và chạy đúng với người dùng bình thường, nhưng có ít nhất 8 lỗ hổng. Với mỗi lỗ hổng, hãy tìm dòng gây lỗi, nêu kẻ tấn công làm được gì và cách sửa:',
      en: 'This one is about security when logging in and resetting a password. This API compiles and works for normal users, but has at least 8 security holes. For each one, find the line that causes it, say what an attacker can do, and how to fix it:',
    },
    context: {
      vi: [
        'ASP.NET Core và EF Core, SQL Server, frontend và API cùng một domain, luôn dùng HTTPS',
        'AllowedHosts giữ giá trị mặc định là "*". Không có giới hạn số request ở bất kỳ đâu khác',
        'Link đặt lại mật khẩu phải chỉ dùng được một lần, trong vòng 30 phút',
        'EmailQueue chỉ đưa email vào hàng đợi rồi trả về ngay. Code của nó đã được lược bỏ',
        'Cả team dev và team hỗ trợ đều đọc được log',
        'Xác nhận email và đăng xuất đã được lược bỏ, không tính là lỗi',
      ],
      en: [
        'ASP.NET Core and EF Core, SQL Server, the frontend and the API are on the same domain, always over HTTPS',
        'AllowedHosts keeps its default value "*". Nothing else limits the number of requests',
        'A password reset link must work only once, within 30 minutes',
        'EmailQueue only puts the email in a queue and returns right away. Its code is left out',
        'The whole dev team and the support team can read the logs',
        'Email confirmation and logging out are left out and do not count as bugs',
      ],
    },
    hints: {
      vi: [
        'Database bị lộ, vì sao kẻ tấn công tìm ra mật khẩu của rất nhiều tài khoản chỉ trong thời gian ngắn?',
        'Tôi có một danh sách email. Làm sao biết email nào có tài khoản ở đây?',
        'Tôi thử 1 triệu mật khẩu phổ biến cho một tài khoản thì có gì cản lại không?',
        'Mã đặt lại mật khẩu dài 64 ký tự, vì sao kẻ tấn công vẫn đoán được chỉ sau vài lần thử?',
        'Email đặt lại mật khẩu do chính hệ thống gửi, vì sao link bên trong lại dẫn đến trang của kẻ tấn công?',
        'Ai đó tìm thấy email đặt lại mật khẩu từ năm ngoái, link đã dùng rồi, họ làm được gì?',
        'Khách biết mình bị hack nên đã đổi mật khẩu, vì sao kẻ tấn công vẫn vào được tài khoản?',
        'Một nhân viên hỗ trợ mở log lên, họ thấy gì mà lẽ ra không được thấy?',
      ],
      en: [
        'The database leaks. Why can an attacker find the passwords of so many accounts in a short time?',
        'I have a list of emails. How can I find out which ones have an account here?',
        'I try 1 million common passwords on one account. Does anything stop me?',
        'The reset code has 64 characters. Why can an attacker still guess it in a few tries?',
        'The system itself sent the password reset email. Why does the link in it lead to the attacker\'s site?',
        'Someone finds a password reset email from last year, and the link was already used. What can they do?',
        'A customer was hacked and changed the password. Why can the attacker still use the account?',
        'A support agent opens the logs. What do they see that should not be there?',
      ],
    },
    language: 'csharp',
    code: `// Program.cs
var builder = WebApplication.CreateBuilder(args);
var connectionString = builder.Configuration.GetConnectionString("Accounts");

builder.Services.AddControllers();
builder.Services.AddDbContext<AccountDbContext>(options => options.UseSqlServer(connectionString));
builder.Services.AddSingleton<IEmailQueue, EmailQueue>();

var app = builder.Build();
app.MapControllers();
app.Run();

public class Account
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string? ResetCodeHash { get; set; }
}

public class Session
{
    public int Id { get; set; }
    public int AccountId { get; set; }
    public string TokenHash { get; set; } = "";
    public DateTime ExpiresAt { get; set; }
}

public class AccountDbContext(DbContextOptions<AccountDbContext> options) : DbContext(options)
{
    public DbSet<Account> Accounts => Set<Account>();
    public DbSet<Session> Sessions => Set<Session>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Account>().HasIndex(account => account.Email).IsUnique();
    }
}

public record SignUpRequest([Required, EmailAddress] string Email, [Required, MinLength(12)] string Password);
public record LoginRequest([Required] string Email, [Required] string Password);
public record ForgotPasswordRequest([Required] string Email);
public record ResetPasswordRequest([Required] string Code, [Required, MinLength(12)] string NewPassword);

[ApiController]
[Route("api/accounts")]
public class AccountsController(
    AccountDbContext database,
    IEmailQueue emailQueue,
    ILogger<AccountsController> logger) : ControllerBase
{
    private const string SessionCookieName = "session";
    private static readonly TimeSpan SessionLifetime = TimeSpan.FromDays(30);

    [HttpPost("sign-up")]
    public async Task<IActionResult> SignUp(SignUpRequest request)
    {
        var isEmailTaken = await database.Accounts.AnyAsync(account => account.Email == request.Email);
        if (isEmailTaken)
        {
            emailQueue.Enqueue(request.Email, "Sign up", "You already have an account. Please log in.");
            return Accepted();
        }

        var newAccount = new Account
        {
            Email = request.Email,
            PasswordHash = ComputeHash(request.Password)
        };
        database.Accounts.Add(newAccount);
        await database.SaveChangesAsync();

        emailQueue.Enqueue(request.Email, "Sign up", "Welcome! Your account is ready.");
        return Accepted();
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        logger.LogInformation("Login attempt: {Request}", request);

        var account = await database.Accounts.SingleOrDefaultAsync(candidate => candidate.Email == request.Email);
        if (account is null)
        {
            return Unauthorized("There is no account with this email.");
        }

        var passwordHash = ComputeHash(request.Password);
        if (account.PasswordHash != passwordHash)
        {
            return Unauthorized("The password is wrong.");
        }

        var tokenBytes = RandomNumberGenerator.GetBytes(32);
        var sessionToken = Convert.ToHexString(tokenBytes);
        var expiresAt = DateTime.UtcNow.Add(SessionLifetime);
        var session = new Session
        {
            AccountId = account.Id,
            TokenHash = ComputeHash(sessionToken),
            ExpiresAt = expiresAt
        };
        database.Sessions.Add(session);
        await database.SaveChangesAsync();

        var cookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.Lax,
            Expires = expiresAt
        };
        Response.Cookies.Append(SessionCookieName, sessionToken, cookieOptions);
        return NoContent();
    }

    [HttpGet("me")]
    public async Task<IActionResult> GetMyEmail()
    {
        var sessionToken = Request.Cookies[SessionCookieName] ?? "";
        var tokenHash = ComputeHash(sessionToken);
        var session = await database.Sessions.SingleOrDefaultAsync(candidate => candidate.TokenHash == tokenHash);
        if (session is null || session.ExpiresAt < DateTime.UtcNow)
        {
            return Unauthorized();
        }

        var account = await database.Accounts.SingleAsync(candidate => candidate.Id == session.AccountId);
        return Ok(new { account.Email });
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request)
    {
        var account = await database.Accounts.SingleOrDefaultAsync(candidate => candidate.Email == request.Email);
        if (account is null)
        {
            return Accepted();
        }

        var resetCode = CreateResetCode();
        account.ResetCodeHash = ComputeHash(resetCode);
        await database.SaveChangesAsync();

        var resetLink = $"https://{Request.Host}/reset-password?code={resetCode}";
        emailQueue.Enqueue(account.Email, "Reset your password", $"Open this link: {resetLink}");
        return Accepted();
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        var resetCodeHash = ComputeHash(request.Code);
        var account = await database.Accounts.SingleOrDefaultAsync(candidate => candidate.ResetCodeHash == resetCodeHash);
        if (account is null)
        {
            return BadRequest("The reset code is wrong.");
        }

        account.PasswordHash = ComputeHash(request.NewPassword);
        await database.SaveChangesAsync();
        return NoContent();
    }

    private static string CreateResetCode()
    {
        var currentSecond = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var random = new Random((int)currentSecond);
        var codeBytes = new byte[32];
        random.NextBytes(codeBytes);
        return Convert.ToHexString(codeBytes);
    }

    private static string ComputeHash(string text)
    {
        var textBytes = Encoding.UTF8.GetBytes(text);
        var hashBytes = SHA256.HashData(textBytes);
        return Convert.ToHexString(hashBytes);
    }
}`,
  },
  {
    id: 'money-transfer',
    group: 'Backend',
    title: 'MoneyTransfer (SQL Server)',
    prompt: {
      vi: 'Các stored procedure chuyển tiền và báo cáo này tạo được, chạy được nhưng có ít nhất 8 lỗi. Với mỗi lỗi, hãy tìm dòng gây lỗi, giải thích vì sao và nêu cách sửa:',
      en: 'These stored procedures for money transfers and reports can be created and run, but they have at least 8 bugs. For each bug, find the line that causes it, explain why, and say how to fix it:',
    },
    context: {
      vi: [
        'SQL Server, isolation level mặc định (READ COMMITTED), nhiều người chuyển tiền cùng lúc',
        'App đã kiểm tra số tiền lớn hơn 0, và coi là chuyển thành công nếu không nhận được lỗi',
        'Nạp tiền mặt cũng là một dòng trong Transfers, với FromAccountId là NULL',
        'Bảng Transfers có trigger ghi thêm một dòng vào bảng AuditLog, bảng này cũng có cột IDENTITY',
        'Bảng Transfers có 50 triệu dòng, CreatedAt lưu theo giờ UTC và báo cáo cũng tính theo giờ UTC',
      ],
      en: [
        'SQL Server, default isolation level (READ COMMITTED), many people transfer money at the same time',
        'The app already checks that the amount is greater than 0, and treats a transfer as successful if it gets no error',
        'A cash deposit is also a row in Transfers, with NULL as FromAccountId',
        'Transfers has a trigger that adds a row to the AuditLog table, which also has an IDENTITY column',
        'Transfers has 50 million rows, CreatedAt is stored in UTC and the report uses UTC too',
      ],
    },
    hints: {
      vi: [
        'Chuyển 10.50, vì sao người nhận được 11.00?',
        'Tài khoản có 100, hai người cùng lúc chuyển đi 80, vì sao số dư xuống -60?',
        'Tài khoản không đủ tiền, vì sao app nhận lỗi "Transaction count after EXECUTE indicates a mismatching number of BEGIN and COMMIT statements"?',
        'An chuyển cho Bình đúng lúc Bình chuyển cho An, vì sao có lúc một trong hai lần chuyển bị hủy?',
        'Nhập tài khoản nhận không tồn tại, vì sao app vẫn báo chuyển thành công?',
        'Vì sao mã giao dịch trả về lại là của một giao dịch khác, hoặc không tồn tại?',
        'Nhiều tài khoản chưa từng chuyển tiền đi, vì sao GetAccountsWithoutTransfers không trả về dòng nào?',
        'CreatedAt đã có index, vì sao báo cáo một tháng vẫn đọc cả 50 triệu dòng?',
      ],
      en: [
        'You transfer 10.50. Why does the receiver get 11.00?',
        'An account has 100, and two people transfer 80 from it at the same time. Why does the balance drop to -60?',
        'The account does not have enough money. Why does the app get the error "Transaction count after EXECUTE indicates a mismatching number of BEGIN and COMMIT statements"?',
        'An transfers money to Binh just as Binh transfers money to An. Why is one of the two transfers sometimes cancelled?',
        'The receiving account does not exist. Why does the app still say the transfer succeeded?',
        'Why does the returned transfer id belong to another transfer, or not exist at all?',
        'Many accounts have never sent money. Why does GetAccountsWithoutTransfers return no rows?',
        'CreatedAt has an index. Why does the report for one month still read all 50 million rows?',
      ],
    },
    language: 'sql',
    code: `CREATE TABLE dbo.Accounts
(
    AccountId INT PRIMARY KEY,
    OwnerName NVARCHAR(100) NOT NULL,
    Balance   DECIMAL(18, 2) NOT NULL
);

CREATE TABLE dbo.Transfers
(
    TransferId    BIGINT IDENTITY PRIMARY KEY,
    FromAccountId INT NULL REFERENCES dbo.Accounts (AccountId),
    ToAccountId   INT NOT NULL REFERENCES dbo.Accounts (AccountId),
    Amount        DECIMAL(18, 2) NOT NULL,
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE INDEX IX_Transfers_CreatedAt ON dbo.Transfers (CreatedAt) INCLUDE (Amount);
GO

CREATE PROCEDURE dbo.TransferMoney
    @FromAccountId INT,
    @ToAccountId   INT,
    @Amount        DECIMAL
AS
BEGIN
    SET NOCOUNT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @Balance DECIMAL(18, 2);

        SELECT @Balance = Balance
        FROM dbo.Accounts
        WHERE AccountId = @FromAccountId;

        IF @Balance < @Amount
            RETURN;

        UPDATE dbo.Accounts
        SET Balance = Balance - @Amount
        WHERE AccountId = @FromAccountId;

        UPDATE dbo.Accounts
        SET Balance = Balance + @Amount
        WHERE AccountId = @ToAccountId;

        INSERT INTO dbo.Transfers (FromAccountId, ToAccountId, Amount)
        VALUES (@FromAccountId, @ToAccountId, @Amount);

        SELECT @@IDENTITY AS TransferId;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        PRINT ERROR_MESSAGE();
    END CATCH
END;
GO

CREATE PROCEDURE dbo.GetAccountsWithoutTransfers
AS
BEGIN
    SET NOCOUNT ON;

    SELECT AccountId, OwnerName
    FROM dbo.Accounts
    WHERE AccountId NOT IN (SELECT FromAccountId FROM dbo.Transfers);
END;
GO

CREATE PROCEDURE dbo.GetMonthlyReport
    @Year  INT,
    @Month INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT COUNT(*) AS TransferCount, SUM(Amount) AS TotalAmount
    FROM dbo.Transfers
    WHERE YEAR(CreatedAt) = @Year
      AND MONTH(CreatedAt) = @Month;
END;`,
  },
  {
    id: 'slow-orders',
    group: 'Backend',
    title: 'SlowOrders (SQL Server)',
    prompt: {
      vi: 'Bài này về index và query chậm. Các bảng và stored procedure này trả về kết quả đúng, nhưng có ít nhất 8 lỗi làm chúng chạy chậm khi có nhiều dữ liệu. Với mỗi lỗi, hãy tìm dòng gây lỗi, giải thích vì sao và nêu cách sửa:',
      en: 'This one is about indexes and slow queries. These tables and stored procedures return correct results, but have at least 8 bugs that make them slow when there is a lot of data. For each bug, find the line that causes it, explain why, and say how to fix it:',
    },
    context: {
      vi: [
        'SQL Server 2022, collation SQL_Latin1_General_CP1_CI_AS',
        '2 triệu khách hàng, 20 triệu đơn hàng, 60 triệu dòng trong OrderItems',
        'Hàng nghìn đơn hàng mới mỗi phút',
        'Khi tìm theo tên, nhân viên luôn gõ từ đầu FullName',
        'Trang danh sách đơn hàng chỉ có nút "Trang trước" và "Trang sau"',
        'GetRevenue: bỏ trống @Status hoặc @FromDate nghĩa là không lọc theo cột đó',
      ],
      en: [
        'SQL Server 2022, collation SQL_Latin1_General_CP1_CI_AS',
        '2 million customers, 20 million orders, 60 million rows in OrderItems',
        'Thousands of new orders every minute',
        'When searching by name, the staff always type FullName from its start',
        'The order list page only has the buttons "Previous page" and "Next page"',
        'GetRevenue: leaving out @Status or @FromDate means no filter on that column',
      ],
    },
    hints: {
      vi: [
        'PhoneNumber đã có index, vì sao tìm một số điện thoại vẫn đọc cả 2 triệu dòng?',
        'FullName đã có index, vì sao tìm theo tên vẫn đọc gần hết index?',
        'Khách chỉ có 5 đơn hàng, index có cả CustomerId và CreatedAt, vì sao GetCustomerOrders vẫn đọc hàng triệu dòng?',
        'OrderId trong OrderItems là khóa ngoại, vì sao lấy các món của một đơn vẫn đọc cả bảng?',
        'Trang 1 mở ngay, vì sao trang 20000 lại rất chậm dù cũng chỉ có 20 dòng?',
        'Tính doanh thu các đơn "Cancelled" trong hôm nay, đã có index phù hợp, vì sao GetRevenue vẫn đọc cả 20 triệu dòng?',
        'Mỗi đơn hàng mới phải ghi vào cả 3 index của Orders. Xóa được index nào mà không query nào chậm đi?',
        'Vì sao thêm dòng vào OrderItems ngày càng chậm, và bảng chiếm nhiều chỗ hơn hẳn dữ liệu thật?',
      ],
      en: [
        'PhoneNumber has an index. Why does searching for one phone number still read all 2 million rows?',
        'FullName has an index. Why does searching by name still read almost the whole index?',
        'A customer has only 5 orders, and an index has both CustomerId and CreatedAt. Why does GetCustomerOrders still read millions of rows?',
        'OrderId in OrderItems is a foreign key. Why does getting the items of one order still read the whole table?',
        'Page 1 opens right away. Why is page 20000 very slow, although it also has only 20 rows?',
        'You ask for the revenue of today\'s "Cancelled" orders, and there is a good index for it. Why does GetRevenue still read all 20 million rows?',
        'Each new order is written to all 3 indexes of Orders. Which one can you drop without making any query slower?',
        'Why does adding rows to OrderItems get slower and slower, and why does the table take much more space than its data?',
      ],
    },
    language: 'sql',
    code: `CREATE TABLE dbo.Customers
(
    CustomerId  INT IDENTITY PRIMARY KEY,
    FullName    NVARCHAR(100) NOT NULL,
    PhoneNumber VARCHAR(15) NOT NULL
);

CREATE TABLE dbo.Orders
(
    OrderId    INT IDENTITY PRIMARY KEY,
    CustomerId INT NOT NULL REFERENCES dbo.Customers (CustomerId),
    Status     VARCHAR(20) NOT NULL,
    Total      DECIMAL(18, 2) NOT NULL,
    CreatedAt  DATETIME2 NOT NULL
);

CREATE TABLE dbo.OrderItems
(
    OrderItemId UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY CLUSTERED,
    OrderId     INT NOT NULL REFERENCES dbo.Orders (OrderId),
    ProductId   INT NOT NULL,
    Quantity    INT NOT NULL
);

CREATE INDEX IX_Customers_FullName ON dbo.Customers (FullName);
CREATE INDEX IX_Customers_PhoneNumber ON dbo.Customers (PhoneNumber) INCLUDE (FullName);

CREATE INDEX IX_Orders_Status ON dbo.Orders (Status);
CREATE INDEX IX_Orders_Status_CreatedAt ON dbo.Orders (Status, CreatedAt) INCLUDE (Total);
CREATE INDEX IX_Orders_CreatedAt_CustomerId ON dbo.Orders (CreatedAt, CustomerId) INCLUDE (Status, Total);
GO

CREATE PROCEDURE dbo.FindCustomerByPhone
    @PhoneNumber NVARCHAR(15)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT CustomerId, FullName
    FROM dbo.Customers
    WHERE PhoneNumber = @PhoneNumber;
END;
GO

CREATE PROCEDURE dbo.FindCustomersByName
    @NameStart NVARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT TOP (20) CustomerId, FullName
    FROM dbo.Customers
    WHERE FullName LIKE N'%' + @NameStart + N'%'
    ORDER BY FullName;
END;
GO

CREATE PROCEDURE dbo.GetCustomerOrders
    @CustomerId INT,
    @FromDate   DATETIME2
AS
BEGIN
    SET NOCOUNT ON;

    SELECT OrderId, Status, Total, CreatedAt
    FROM dbo.Orders
    WHERE CustomerId = @CustomerId
      AND CreatedAt >= @FromDate
    ORDER BY CreatedAt DESC;
END;
GO

CREATE PROCEDURE dbo.GetOrderItems
    @OrderId INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT ProductId, Quantity
    FROM dbo.OrderItems
    WHERE OrderId = @OrderId;
END;
GO

CREATE PROCEDURE dbo.GetOrderPage
    @PageNumber INT,
    @PageSize   INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT OrderId, CustomerId, Status, Total, CreatedAt
    FROM dbo.Orders
    ORDER BY OrderId DESC
    OFFSET (@PageNumber - 1) * @PageSize ROWS
    FETCH NEXT @PageSize ROWS ONLY;
END;
GO

CREATE PROCEDURE dbo.GetRevenue
    @Status   VARCHAR(20) = NULL,
    @FromDate DATETIME2 = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT COUNT(*) AS OrderCount, SUM(Total) AS Revenue
    FROM dbo.Orders
    WHERE (@Status IS NULL OR Status = @Status)
      AND (@FromDate IS NULL OR CreatedAt >= @FromDate);
END;`,
  },
  {
    id: 'invoice-import',
    group: 'Backend',
    title: 'InvoiceImport (Security, ASP.NET Core)',
    prompt: {
      vi: 'Bài này về bảo mật khi nhận file và webhook. API hóa đơn này compile được và chạy đúng với người dùng bình thường, nhưng có ít nhất 8 lỗ hổng. Với mỗi lỗ hổng, hãy tìm dòng gây lỗi, nêu kẻ tấn công làm được gì và cách sửa:',
      en: 'This one is about security when receiving files and webhooks. This invoice API compiles and works for normal users, but has at least 8 security holes. For each one, find the line that causes it, say what an attacker can do, and how to fix it:',
    },
    context: {
      vi: [
        'ASP.NET Core và EF Core, SQL Server. Frontend và API cùng một domain, đăng nhập bằng cookie',
        'Phần đăng nhập đã được lược bỏ. Ai cũng đăng ký được một công ty, CompanyId nằm trong cookie',
        'Người dùng mở file bằng link api/files/{id} ngay trong trình duyệt. Mỗi request tối đa 30 MB',
        'Server nằm trong mạng nội bộ, cùng với các trang quản trị không cần đăng nhập',
        'File trong thư mục imports được một job nền đọc sau. Code của job đã được lược bỏ',
        'Ngân hàng gọi api/payment-events khi có tiền vào, kèm chữ ký trong header X-Signature. Người trả tiền tự nhập số tiền',
        'Ngân hàng gửi lần lượt từng sự kiện, và gửi lại nếu không nhận được trả lời trong 10 giây',
        'Company.Balance là số tiền công ty rút được về ngân hàng',
      ],
      en: [
        'ASP.NET Core and EF Core, SQL Server. The frontend and the API are on the same domain, with a login cookie',
        'Login is left out. Anyone can sign up a company, and CompanyId is in the cookie',
        'Users open a file with the link api/files/{id} right in the browser. A request can be at most 30 MB',
        'The server is in an internal network, next to admin pages that need no login',
        'A background job reads the files in the imports folder later. Its code is left out',
        'The bank calls api/payment-events when money arrives, with a signature in the X-Signature header. The payer types the amount',
        'The bank sends events one at a time, and sends an event again if it gets no reply within 10 seconds',
        'Company.Balance is the money the company can withdraw to its bank account',
      ],
    },
    hints: {
      vi: [
        'Tôi tự gọi api/payment-events mà không gửi header X-Signature thì sao?',
        'Ngân hàng không nhận được trả lời kịp nên gửi lại sự kiện. Số dư tăng mấy lần?',
        'Hóa đơn 5000000 đồng, khách chỉ chuyển 1 đồng, vì sao hóa đơn vẫn được ghi là đã thanh toán?',
        'Tôi nhập link http://localhost:8080/admin để tải hóa đơn, rồi mở file vừa tải thì thấy gì?',
        'Tôi upload một file HTML có chứa script rồi gửi link cho đồng nghiệp cùng công ty. Họ bấm vào thì sao?',
        'Trong file ZIP có một file tên là ../../appsettings.json. Nó được ghi vào đâu?',
        'File ZIP chỉ có 10 MB, vì sao ổ đĩa của server bị đầy?',
        'Số hóa đơn trong file XML là &secret;, vì sao kết quả trả về lại chứa nội dung một file trên server?',
      ],
      en: [
        'What if I call api/payment-events myself, without the X-Signature header?',
        'The bank gets no reply in time and sends the event again. How many times does the balance go up?',
        'The invoice is 5000000 VND and the customer sends only 1 VND. Why is the invoice still marked as paid?',
        'I enter the link http://localhost:8080/admin to download an invoice, then open the saved file. What do I see?',
        'I upload an HTML file with a script in it and send the link to a colleague in my company. What happens when they click it?',
        'A ZIP file contains a file named ../../appsettings.json. Where is it written?',
        'The ZIP file is only 10 MB. Why is the server\'s disk full?',
        'The invoice number in the XML file is &secret;. Why does the response contain a file from the server?',
      ],
    },
    language: 'csharp',
    code: `// Program.cs
var builder = WebApplication.CreateBuilder(args);
var connectionString = builder.Configuration.GetConnectionString("Invoices");

builder.Services.AddControllers();
builder.Services.AddDbContext<InvoiceDbContext>(options => options.UseSqlServer(connectionString));
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie();
builder.Services.AddHttpClient("download", client =>
{
    client.Timeout = TimeSpan.FromSeconds(10);
    client.MaxResponseContentBufferSize = 10_000_000;
});

var app = builder.Build();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();

public class Company
{
    public int Id { get; set; }
    public decimal Balance { get; set; }
}

public class Invoice
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public string Number { get; set; } = "";
    public decimal Amount { get; set; }
    public bool IsPaid { get; set; }
}

public class StoredFile
{
    public Guid Id { get; set; }
    public int CompanyId { get; set; }
    public string ContentType { get; set; } = "";
}

public class InvoiceDbContext(DbContextOptions<InvoiceDbContext> options) : DbContext(options)
{
    public DbSet<Company> Companies => Set<Company>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<StoredFile> StoredFiles => Set<StoredFile>();
}

public record DownloadRequest([Required] Uri FileUrl);
public record PaymentEvent(string EventId, int InvoiceId, decimal Amount);

[ApiController]
[Authorize]
[Route("api/files")]
public class FilesController(
    InvoiceDbContext database,
    IHttpClientFactory httpClientFactory,
    IWebHostEnvironment environment) : ControllerBase
{
    private int CurrentCompanyId => int.Parse(User.FindFirstValue("CompanyId")!);

    [HttpPost]
    public async Task<ActionResult<Guid>> UploadFile(IFormFile file)
    {
        await using var fileStream = file.OpenReadStream();
        return await SaveFileAsync(fileStream, file.ContentType);
    }

    [HttpPost("from-url")]
    public async Task<ActionResult<Guid>> DownloadFromUrl(DownloadRequest request)
    {
        var client = httpClientFactory.CreateClient("download");
        var content = await client.GetByteArrayAsync(request.FileUrl);
        using var contentStream = new MemoryStream(content);
        return await SaveFileAsync(contentStream, "application/pdf");
    }

    [HttpGet("{fileId:guid}")]
    public async Task<IActionResult> OpenFile(Guid fileId)
    {
        var storedFile = await database.StoredFiles.FindAsync(fileId);
        if (storedFile is null || storedFile.CompanyId != CurrentCompanyId)
        {
            return NotFound();
        }

        var filePath = GetFilePath(fileId);
        return PhysicalFile(filePath, storedFile.ContentType);
    }

    [HttpPost("zip")]
    public IActionResult UploadZip(IFormFile zipFile)
    {
        var importId = Guid.NewGuid().ToString();
        var importFolder = Path.Combine(environment.ContentRootPath, "imports", importId);

        using var zipStream = zipFile.OpenReadStream();
        using var archive = new ZipArchive(zipStream);
        foreach (var entry in archive.Entries)
        {
            var isFolder = entry.Name == "";
            if (isFolder)
            {
                continue;
            }

            var destinationPath = Path.Combine(importFolder, entry.FullName);
            var destinationFolder = Path.GetDirectoryName(destinationPath)!;
            Directory.CreateDirectory(destinationFolder);
            entry.ExtractToFile(destinationPath, overwrite: true);
        }

        return Accepted();
    }

    private async Task<Guid> SaveFileAsync(Stream content, string contentType)
    {
        var storedFile = new StoredFile
        {
            Id = Guid.NewGuid(),
            CompanyId = CurrentCompanyId,
            ContentType = contentType
        };

        var filePath = GetFilePath(storedFile.Id);
        await using (var fileOnDisk = System.IO.File.Create(filePath))
        {
            await content.CopyToAsync(fileOnDisk);
        }

        database.StoredFiles.Add(storedFile);
        await database.SaveChangesAsync();
        return storedFile.Id;
    }

    private string GetFilePath(Guid fileId)
    {
        return Path.Combine(environment.ContentRootPath, "files", fileId.ToString());
    }
}

[ApiController]
[Authorize]
[Route("api/invoices")]
public class InvoicesController(InvoiceDbContext database) : ControllerBase
{
    private int CurrentCompanyId => int.Parse(User.FindFirstValue("CompanyId")!);

    [HttpPost("xml")]
    public async Task<ActionResult<Invoice>> ImportXml(IFormFile xmlFile)
    {
        var readerSettings = new XmlReaderSettings
        {
            DtdProcessing = DtdProcessing.Parse,
            XmlResolver = new XmlUrlResolver()
        };
        using var xmlStream = xmlFile.OpenReadStream();
        using var xmlReader = XmlReader.Create(xmlStream, readerSettings);
        var invoiceElement = XDocument.Load(xmlReader).Root!;

        var newInvoice = new Invoice
        {
            CompanyId = CurrentCompanyId,
            Number = invoiceElement.Element("Number")!.Value,
            Amount = (decimal)invoiceElement.Element("Amount")!
        };
        database.Invoices.Add(newInvoice);
        await database.SaveChangesAsync();
        return newInvoice;
    }
}

[ApiController]
[Route("api/payment-events")]
public class PaymentEventsController(InvoiceDbContext database, IConfiguration configuration) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> ReceivePaymentEvent()
    {
        using var bodyReader = new StreamReader(Request.Body);
        var body = await bodyReader.ReadToEndAsync();

        string? signature = Request.Headers["X-Signature"];
        if (signature is not null && !IsSignatureValid(body, signature))
        {
            return Unauthorized();
        }

        var paymentEvent = JsonSerializer.Deserialize<PaymentEvent>(body, JsonSerializerOptions.Web)!;
        var invoice = await database.Invoices.FindAsync(paymentEvent.InvoiceId);
        if (invoice is null)
        {
            return NotFound();
        }

        var company = await database.Companies.SingleAsync(candidate => candidate.Id == invoice.CompanyId);
        company.Balance += paymentEvent.Amount;
        invoice.IsPaid = true;
        await database.SaveChangesAsync();
        return NoContent();
    }

    private bool IsSignatureValid(string body, string signature)
    {
        var secretBytes = Encoding.UTF8.GetBytes(configuration["Bank:WebhookSecret"]!);
        var bodyBytes = Encoding.UTF8.GetBytes(body);
        var expectedSignatureBytes = HMACSHA256.HashData(secretBytes, bodyBytes);
        var expectedSignature = Convert.ToHexString(expectedSignatureBytes);

        var expectedTextBytes = Encoding.UTF8.GetBytes(expectedSignature);
        var receivedTextBytes = Encoding.UTF8.GetBytes(signature);
        return CryptographicOperations.FixedTimeEquals(expectedTextBytes, receivedTextBytes);
    }
}`,
  },
  {
    id: 'checkout-tests',
    group: 'Backend',
    title: 'CheckoutTests (C#, xUnit)',
    prompt: {
      vi: 'Bài này về unit test. Cả 8 test đều pass, nhưng các test này có ít nhất 8 lỗi: có test vẫn pass khi code sai, có test sẽ fail dù code đúng. Hãy tìm lỗi trong CheckoutTests.cs, giải thích vì sao và nêu cách sửa. Trong Checkout.cs cũng có 2 lỗi thật mà các test đang che mất:',
      en: 'This one is about unit tests. All 8 tests pass, but they have at least 8 bugs: some still pass when the code is wrong, and some will fail although the code is right. Find the bugs in CheckoutTests.cs, explain why, and say how to fix them. Checkout.cs also has 2 real bugs that these tests hide:',
    },
    context: {
      vi: [
        '.NET, xUnit và Moq. Test được viết vào năm 2026, trên máy dùng tiếng Anh (Mỹ)',
        'Yêu cầu: coupon giảm theo phần trăm, nhưng tối đa 100000 đồng',
        'Yêu cầu: tổng tiền không bao giờ âm, kể cả khi DiscountRate bị nhập sai',
        'Yêu cầu: miễn phí giao hàng khi tổng tiền sau giảm giá từ 1000000 đồng trở lên',
        'xUnit tạo một object CheckoutTests mới cho mỗi test. Khi chạy cả class, Receipt_shows_the_paid_amount chạy trước Paying_charges_the_customer',
      ],
      en: [
        '.NET, xUnit and Moq. The tests were written in 2026, on a computer set to English (US)',
        'Requirement: a coupon takes a percentage off, but at most 100000 VND',
        'Requirement: the total is never negative, even when DiscountRate was entered wrong',
        'Requirement: shipping is free when the total after the discount is 1000000 VND or more',
        'xUnit creates a new CheckoutTests object for each test. When the whole class runs, Receipt_shows_the_paid_amount runs before Paying_charges_the_customer',
      ],
    },
    hints: {
      vi: [
        'Đơn 2000000 đồng dùng coupon 10% phải trả 1900000, code lại tính 1800000. Vì sao Coupon_reduces_the_total vẫn pass?',
        'Ai đó đổi >= thành > ở dòng tính phí giao hàng. Vì sao không test nào fail?',
        'Xóa phần kiểm tra giỏ hàng trống trong CalculateTotal, vì sao Empty_cart_is_rejected vẫn pass?',
        'Xóa phần kiểm tra coupon hết hạn, vì sao Expired_coupon_is_rejected vẫn pass? Exception đến từ đâu?',
        'Đơn 100000 đồng với DiscountRate 1.5, code thật trả về -20000. Total_is_never_negative đang kiểm tra code nào?',
        'Code quên gọi ChargeAsync khi khách dùng coupon. Vì sao Paying_charges_the_customer fail khi chạy riêng, nhưng pass khi chạy cả class?',
        'Không ai sửa code, vì sao đầu năm 2028 có 2 test tự nhiên fail?',
        'Vì sao Receipt_shows_the_paid_amount pass trên máy bạn nhưng fail trên máy đồng nghiệp dùng Windows tiếng Việt?',
      ],
      en: [
        'A 2000000 VND order with a 10% coupon should cost 1900000, but the code returns 1800000. Why does Coupon_reduces_the_total still pass?',
        'Someone changes >= to > in the line about free shipping. Why does no test fail?',
        'You delete the empty cart check in CalculateTotal. Why does Empty_cart_is_rejected still pass?',
        'You delete the check for expired coupons. Why does Expired_coupon_is_rejected still pass? Where does the exception come from?',
        'For a 100000 VND order with a DiscountRate of 1.5, the real code returns -20000. Which code does Total_is_never_negative check?',
        'The code forgets to call ChargeAsync when a coupon is used. Why does Paying_charges_the_customer fail on its own, but pass when the whole class runs?',
        'Nobody changed the code. Why do 2 tests suddenly fail at the start of 2028?',
        'Why does Receipt_shows_the_paid_amount pass on your computer but fail for a colleague with Vietnamese Windows?',
      ],
    },
    language: 'csharp',
    code: `// ===== Checkout.cs =====
public record Coupon(decimal DiscountRate, DateTimeOffset ExpiresAt);

public interface IPaymentGateway
{
    Task ChargeAsync(string orderId, decimal amount);
}

public interface ITotalCalculator
{
    decimal CalculateTotal(decimal itemsTotal, Coupon? coupon);
}

public class TotalCalculator(TimeProvider timeProvider) : ITotalCalculator
{
    private const decimal FreeShippingMinimum = 1_000_000;
    private const decimal ShippingFee = 30_000;

    public decimal CalculateTotal(decimal itemsTotal, Coupon? coupon)
    {
        if (itemsTotal <= 0)
        {
            throw new ArgumentException("The cart is empty.");
        }

        var currentTime = timeProvider.GetUtcNow();
        if (coupon is not null && coupon.ExpiresAt < currentTime)
        {
            throw new InvalidOperationException("The coupon has expired.");
        }

        var discountRate = coupon?.DiscountRate ?? 0;
        var discountedTotal = itemsTotal - itemsTotal * discountRate;
        var isShippingFree = discountedTotal >= FreeShippingMinimum;
        return isShippingFree ? discountedTotal : discountedTotal + ShippingFee;
    }
}

public class CheckoutService(ITotalCalculator totalCalculator, IPaymentGateway paymentGateway)
{
    public async Task<string> PayAsync(string orderId, decimal itemsTotal, Coupon? coupon)
    {
        var total = totalCalculator.CalculateTotal(itemsTotal, coupon);
        await paymentGateway.ChargeAsync(orderId, total);
        return $"Paid {total:N0} VND";
    }
}

// ===== CheckoutTests.cs =====
public class FakePaymentGateway : IPaymentGateway
{
    public List<string> ChargedOrderIds { get; } = new();

    public Task ChargeAsync(string orderId, decimal amount)
    {
        ChargedOrderIds.Add(orderId);
        return Task.CompletedTask;
    }
}

public class CheckoutTests
{
    private static readonly FakePaymentGateway PaymentGateway = new();
    private static readonly Coupon ValidCoupon = new(0.1m, new DateTimeOffset(2027, 12, 31, 0, 0, 0, TimeSpan.Zero));
    private static readonly Coupon ExpiredCoupon = new(0.1m, new DateTimeOffset(2020, 1, 1, 0, 0, 0, TimeSpan.Zero));

    private readonly TotalCalculator _totalCalculator = new(TimeProvider.System);

    [Fact]
    public void Coupon_reduces_the_total()
    {
        var itemsTotal = 2_000_000m;

        var total = _totalCalculator.CalculateTotal(itemsTotal, ValidCoupon);

        var expectedTotal = itemsTotal - itemsTotal * ValidCoupon.DiscountRate;
        Assert.Equal(expectedTotal, total);
    }

    [Theory]
    [InlineData(500_000, 530_000)]
    [InlineData(2_000_000, 2_000_000)]
    public void Shipping_is_free_from_1_000_000(int itemsTotal, int expectedTotal)
    {
        var total = _totalCalculator.CalculateTotal(itemsTotal, null);

        Assert.Equal(expectedTotal, total);
    }

    [Fact]
    public void Empty_cart_is_rejected()
    {
        try
        {
            _totalCalculator.CalculateTotal(0, null);
        }
        catch (ArgumentException exception)
        {
            Assert.Equal("The cart is empty.", exception.Message);
        }
    }

    [Fact]
    public async Task Expired_coupon_is_rejected()
    {
        var checkoutService = new CheckoutService(null!, PaymentGateway);

        await Assert.ThrowsAnyAsync<Exception>(() => checkoutService.PayAsync("order-1", 200_000, ExpiredCoupon));
    }

    [Fact]
    public void Total_is_never_negative()
    {
        var tooBigCoupon = new Coupon(1.5m, ValidCoupon.ExpiresAt);
        var calculatorMock = new Mock<ITotalCalculator>();
        calculatorMock.Setup(calculator => calculator.CalculateTotal(100_000, tooBigCoupon)).Returns(0);

        var total = calculatorMock.Object.CalculateTotal(100_000, tooBigCoupon);

        Assert.True(total >= 0);
    }

    [Fact]
    public async Task Receipt_shows_the_paid_amount()
    {
        var checkoutService = new CheckoutService(_totalCalculator, PaymentGateway);

        var receipt = await checkoutService.PayAsync("order-1", 2_000_000, null);

        Assert.Equal("Paid 2,000,000 VND", receipt);
    }

    [Fact]
    public async Task Paying_charges_the_customer()
    {
        var checkoutService = new CheckoutService(_totalCalculator, PaymentGateway);

        await checkoutService.PayAsync("order-1", 200_000, ValidCoupon);

        Assert.Contains("order-1", PaymentGateway.ChargedOrderIds);
    }
}`,
  },
  {
    id: 'payment-events',
    group: 'Frontend',
    title: 'PaymentEvents (TypeScript)',
    prompt: {
      vi: 'Các hàm xử lý thanh toán này không có lỗi TypeScript dù đã bật strict, nhưng có ít nhất 8 lỗi bị kiểu dữ liệu che mất. Với mỗi lỗi, hãy tìm dòng gây lỗi, giải thích vì sao TypeScript không báo, và sửa sao cho TypeScript báo được:',
      en: 'These payment functions have no TypeScript errors, even in strict mode, but have at least 8 bugs that the types hide. For each bug, find the line that causes it, explain why TypeScript does not report it, and fix it so that TypeScript would:',
    },
    context: {
      vi: [
        'TypeScript bật strict, không bật noUncheckedIndexedAccess',
        'Dữ liệu từ API đã được kiểm tra, luôn đúng với PaymentEvent, Customer và RawSettings',
        'Loại "disputed" mới được thêm tuần trước: khách khiếu nại và ngân hàng lấy lại tiền từ cửa hàng',
        'Khách xóa tài khoản thì không còn trong danh sách customers, nhưng các thanh toán cũ vẫn còn',
        'refundAmount là ô nhập số trong form hoàn tiền, đã kiểm tra là không để trống',
      ],
      en: [
        'TypeScript with strict on and noUncheckedIndexedAccess off',
        'Data from the API is already checked and always matches PaymentEvent, Customer and RawSettings',
        'The "disputed" type was added last week: the customer complains and the bank takes the money back from the shop',
        'Customers who delete their account are no longer in customers, but their old payments are still there',
        'refundAmount is a number field in the refund form, already checked to be filled in',
      ],
    },
    hints: {
      vi: [
        'Vì sao phí giao dịch luôn là NaN?',
        'Cài đặt chỉ cho hoàn tối đa 1000000, vì sao hoàn 5000000 vẫn được?',
        'Hoàn 50000, phí ngân hàng 2000, vì sao tổng là 500002000?',
        'Vì sao trang lịch sử bị lỗi với một số thanh toán cũ?',
        'Cửa hàng mới mở, chưa có thanh toán nào, vì sao trang tổng quan bị lỗi?',
        'Ngân hàng đã lấy lại tiền, vì sao số dư không giảm?',
        'Chưa hoàn tiền cho ai, vì sao tổng tiền đã hoàn lại lớn hơn 0?',
        'Vì sao trên màn hình có dòng "undefined: order 12"?',
      ],
      en: [
        'Why is the transaction fee always NaN?',
        'The settings allow a refund of at most 1000000. Why can you still refund 5000000?',
        'You refund 50000 and the bank fee is 2000. Why is the total 500002000?',
        'Why does the history page crash for some old payments?',
        'A new shop has no payments yet. Why does the overview page crash?',
        'The bank took the money back. Why does the balance not go down?',
        'Nobody got a refund yet. Why is the refunded total greater than 0?',
        'Why does the screen show "undefined: order 12"?',
      ],
    },
    language: 'tsx',
    code: `interface PaymentDetails {
  orderId: number
  customerId: number
  amount: number
  occurredAt: number
}

interface PaidEvent extends PaymentDetails {
  type: 'paid'
}

interface RefundedEvent extends PaymentDetails {
  type: 'refunded'
  reason: string
}

interface DisputedEvent extends PaymentDetails {
  type: 'disputed'
}

export type PaymentEvent = PaidEvent | RefundedEvent | DisputedEvent

export interface Customer {
  id: number
  name: string
}

export interface RawSettings {
  fee_rate: number
  bank_fee: number
  maximum_refund: number
}

export interface PaymentSettings {
  feeRate: number
  bankFee: number
  maximumRefund: number
}

const EVENT_LABELS: Record<string, string> = {
  paid: 'Paid',
  refunded: 'Refunded',
}

export function toPaymentSettings(rawSettings: RawSettings): PaymentSettings {
  const settings = {} as PaymentSettings
  settings.feeRate = rawSettings.fee_rate
  settings.bankFee = rawSettings.bank_fee
  return settings
}

export function calculateFee(amount: number, settings: any): number {
  return amount * settings.feeRatio
}

export function readRefundAmount(formData: FormData): number {
  return formData.get('refundAmount') as unknown as number
}

export function isRefundAllowed(refundAmount: number, settings: PaymentSettings): boolean {
  if (refundAmount > settings.maximumRefund) {
    return false
  }

  return true
}

export function calculateRefundCost(refundAmount: number, settings: PaymentSettings): number {
  return refundAmount + settings.bankFee
}

export function getCustomerName(event: PaymentEvent, customers: Customer[]): string {
  const customer = customers.find((candidate) => candidate.id === event.customerId)
  return customer!.name
}

function isRefundedEvent(event: PaymentEvent): event is RefundedEvent {
  return 'amount' in event
}

export function calculateRefundedTotal(events: PaymentEvent[]): number {
  const refundedEvents = events.filter(isRefundedEvent)
  return refundedEvents.reduce((total, event) => total + event.amount, 0)
}

function getBalanceChange(event: PaymentEvent): number {
  switch (event.type) {
    case 'paid':
      return event.amount
    case 'refunded':
      return -event.amount
    default:
      return 0
  }
}

export function calculateBalance(events: PaymentEvent[]): number {
  return events.reduce((balance, event) => balance + getBalanceChange(event), 0)
}

export function describeEvent(event: PaymentEvent): string {
  const label = EVENT_LABELS[event.type]
  return \`\${label}: order \${event.orderId}\`
}

export function describeLatestEvent(events: PaymentEvent[]): string {
  const newestFirst = events.toSorted((first, second) => second.occurredAt - first.occurredAt)
  const latestEvent = newestFirst[0]
  return describeEvent(latestEvent)
}`,
  },
  {
    id: 'product-search',
    group: 'Frontend',
    title: 'ProductSearch (React + TypeScript)',
    prompt: {
      vi: 'Component tìm sản phẩm này không có lỗi TypeScript nhưng có ít nhất 7 lỗi. Với mỗi lỗi, hãy tìm dòng gây lỗi, giải thích vì sao và nêu cách sửa:',
      en: 'This product search component has no TypeScript errors but has at least 7 bugs. For each bug, find the line that causes it, explain why, and say how to fix it:',
    },
    context: {
      vi: [
        REACT_CONTEXT,
        'Component cha đổi categoryId khi người dùng chọn danh mục khác',
        'API trả về mảng Product khi thành công, thỉnh thoảng trả lỗi 500 hoặc mất kết nối',
        'Request gửi trước có thể trả lời sau',
      ],
      en: [
        REACT_CONTEXT,
        'The parent changes categoryId when the user picks another category',
        'The API returns an array of Product on success, and sometimes returns a 500 error or drops the connection',
        'A request that was sent first can be answered last',
      ],
    },
    hints: {
      vi: [
        'Vì sao đổi sang danh mục khác mà danh sách vẫn là của danh mục cũ?',
        'Vì sao gõ nhanh "coat", đôi khi lại ra kết quả của "co"?',
        'Server lỗi một lần thì dòng "Loading..." có biến mất không?',
        'Vì sao dòng "Updated ... seconds ago" lên 1 rồi đứng yên?',
        'Vì sao bấm "Sort by price" mà danh sách không đổi ngay?',
        'Nhập số lượng 5 cho một sản phẩm rồi tìm từ khóa khác, vì sao số 5 lại nằm ở sản phẩm khác?',
        'Khi không có sản phẩm nào, số 0 trên màn hình ở đâu ra?',
      ],
      en: [
        'Why does the list still show the old category after you pick another one?',
        'Why does typing "coat" quickly sometimes show the results for "co"?',
        'If the server fails once, does "Loading..." ever go away?',
        'Why does "Updated ... seconds ago" go to 1 and then stop?',
        'Why does the list not change right away when you click "Sort by price"?',
        'You enter a quantity of 5 for one product, then search for something else. Why is the 5 now on a different product?',
        'When there are no products, where does the 0 on the screen come from?',
      ],
    },
    language: 'tsx',
    code: `import { useEffect, useState } from 'react'

interface Product {
  id: number
  name: string
  price: number
}

interface ProductSearchProps {
  categoryId: number
}

export function ProductSearch({ categoryId }: ProductSearchProps) {
  const [keyword, setKeyword] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [secondsSinceUpdate, setSecondsSinceUpdate] = useState(0)

  useEffect(() => {
    async function loadProducts() {
      setIsLoading(true)
      const searchParameters = new URLSearchParams({
        category: String(categoryId),
        keyword,
      })
      const response = await fetch(\`/api/products?\${searchParameters}\`)
      const loadedProducts = (await response.json()) as Product[]
      setProducts(loadedProducts)
      setSecondsSinceUpdate(0)
      setIsLoading(false)
    }

    loadProducts()
  }, [keyword])

  useEffect(() => {
    const timerId = setInterval(() => {
      setSecondsSinceUpdate(secondsSinceUpdate + 1)
    }, 1000)

    return () => clearInterval(timerId)
  }, [])

  function sortByPrice() {
    products.sort((first, second) => first.price - second.price)
    setProducts(products)
  }

  return (
    <section>
      <input
        aria-label="Search products"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
      />
      <button type="button" onClick={sortByPrice}>
        Sort by price
      </button>

      {isLoading && <p>Loading...</p>}
      {products.length && <p>{products.length} products found</p>}
      <p>Updated {secondsSinceUpdate} seconds ago</p>

      <ul>
        {products.map((product, index) => (
          <li key={index}>
            {product.name}: {product.price}
            <input
              type="number"
              aria-label={\`Quantity of \${product.name}\`}
              defaultValue={1}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}`,
  },
  {
    id: 'checkout-form',
    group: 'Frontend',
    title: 'CheckoutForm (React + TypeScript)',
    prompt: {
      vi: 'Form đặt hàng này không có lỗi TypeScript nhưng có ít nhất 7 lỗi. Với mỗi lỗi, hãy tìm dòng gây lỗi, giải thích vì sao và nêu cách sửa:',
      en: 'This checkout form has no TypeScript errors but has at least 7 bugs. For each bug, find the line that causes it, explain why, and say how to fix it:',
    },
    context: {
      vi: [
        REACT_CONTEXT,
        'Component cha tải địa chỉ đã lưu từ API. Trong lúc chờ, savedAddress là chuỗi rỗng',
        'API trả về { id } khi thành công, thỉnh thoảng trả lỗi 500 kèm JSON { message }',
        'Mỗi request POST tạo một đơn hàng mới',
        'Giá tính bằng đồng',
      ],
      en: [
        REACT_CONTEXT,
        'The parent loads the saved address from an API. While it is loading, savedAddress is an empty string',
        'The API returns { id } on success, and sometimes returns a 500 error with the JSON { message }',
        'Each POST request creates a new order',
        'Prices are in VND',
      ],
    },
    hints: {
      vi: [
        'Địa chỉ đã lưu tải xong rồi, vì sao ô "Address" vẫn trống?',
        'Tiền hàng 100000 đồng, tip 20000 đồng, vì sao tổng lại là 10000020000?',
        'Vì sao bấm "Add 2 gift bags" mà chỉ thêm 1 túi?',
        'Khách chỉ bấm thêm túi quà, vì sao đơn hàng lại được gửi đi?',
        'Vì sao bấm "Place order" thì cả trang tải lại?',
        'Mạng chậm, khách bấm "Place order" hai lần thì có mấy đơn hàng?',
        'Server trả lỗi 500 thì khách có thấy thông báo lỗi không?',
      ],
      en: [
        'The saved address has finished loading. Why is the "Address" field still empty?',
        'The items cost 100000 VND and the tip is 20000 VND. Why is the total 10000020000?',
        'Why does clicking "Add 2 gift bags" add only 1 bag?',
        'The customer only clicks to add gift bags. Why is the order sent?',
        'Why does the whole page reload when you click "Place order"?',
        'The network is slow and the customer clicks "Place order" twice. How many orders are created?',
        'If the server returns a 500 error, does the customer see an error message?',
      ],
    },
    language: 'tsx',
    code: `import { useState } from 'react'

interface CartItem {
  productId: number
  name: string
  price: number
  quantity: number
}

interface Order {
  id: number
}

interface CheckoutFormProps {
  items: CartItem[]
  savedAddress: string
  onOrderPlaced: (orderId: number) => void
}

const GIFT_BAG_PRICE = 5000

export function CheckoutForm({ items, savedAddress, onOrderPlaced }: CheckoutFormProps) {
  const [address, setAddress] = useState(savedAddress)
  const [giftBagCount, setGiftBagCount] = useState(0)
  const [tip, setTip] = useState('0')
  const [errorMessage, setErrorMessage] = useState('')

  const itemsTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const giftBagTotal = giftBagCount * GIFT_BAG_PRICE
  const total = itemsTotal + giftBagTotal + tip

  function addTwoGiftBags() {
    setGiftBagCount(giftBagCount + 1)
    setGiftBagCount(giftBagCount + 1)
  }

  async function placeOrder() {
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, address, giftBagCount, tip, total }),
      })
      const order = (await response.json()) as Order
      onOrderPlaced(order.id)
    } catch {
      setErrorMessage('Could not place the order. Please try again.')
    }
  }

  return (
    <form onSubmit={placeOrder}>
      <ul>
        {items.map((item) => (
          <li key={item.productId}>
            {item.name} x {item.quantity}
          </li>
        ))}
      </ul>

      <label>
        Address
        <input value={address} onChange={(event) => setAddress(event.target.value)} />
      </label>
      <label>
        Tip for the driver
        <input
          type="number"
          min="0"
          value={tip}
          onChange={(event) => setTip(event.target.value)}
        />
      </label>

      <p>Gift bags: {giftBagCount}</p>
      <button onClick={addTwoGiftBags}>Add 2 gift bags</button>

      <p>Total: {total} VND</p>
      {errorMessage && <p role="alert">{errorMessage}</p>}
      <button type="submit">Place order</button>
    </form>
  )
}`,
  },
  {
    id: 'chat-room',
    group: 'Frontend',
    title: 'ChatRoom (React + TypeScript)',
    prompt: {
      vi: 'Component chat này không có lỗi TypeScript nhưng có ít nhất 7 lỗi. Với mỗi lỗi, hãy tìm dòng gây lỗi, giải thích vì sao và nêu cách sửa:',
      en: 'This chat component has no TypeScript errors but has at least 7 bugs. For each bug, find the line that causes it, explain why, and say how to fix it:',
    },
    context: {
      vi: [
        REACT_CONTEXT,
        'Component cha đổi roomId khi người dùng chọn phòng khác',
        'Server gửi mỗi tin nhắn cho mọi người trong phòng, kể cả người gửi',
        'Tin nhắn là JSON, ví dụ { "id": 1, "author": "Lan", "text": "Hi", "sentAt": "2026-12-28T09:30:00Z" }',
        'Mở kết nối WebSocket có thể mất vài giây',
      ],
      en: [
        REACT_CONTEXT,
        'The parent changes roomId when the user picks another room',
        'The server sends each message to everyone in the room, including the sender',
        'A message is JSON, for example { "id": 1, "author": "Lan", "text": "Hi", "sentAt": "2026-12-28T09:30:00Z" }',
        'Opening the WebSocket connection can take a few seconds',
      ],
    },
    hints: {
      vi: [
        'Vì sao cả component bị lỗi ngay khi tin nhắn đầu tiên đến?',
        'Có 3 tin nhắn đến lần lượt, vì sao màn hình chỉ còn tin cuối?',
        'Vừa chuyển từ phòng 1 sang phòng 2, vì sao vẫn thấy các tin nhắn cũ của phòng 1?',
        'Đã ở phòng 2 một lúc, vì sao tin nhắn mới của phòng 1 vẫn hiện ra?',
        'Đã kết nối xong, vì sao màn hình vẫn ghi "Connecting..."?',
        'Vì sao gõ một chữ thì ô nhập mất con trỏ?',
        'Vừa mở phòng đã bấm "Send" ngay thì chuyện gì xảy ra?',
      ],
      en: [
        'Why does the whole component crash as soon as the first message arrives?',
        'Three messages arrive one after another. Why is only the last one on the screen?',
        'You just moved from room 1 to room 2. Why do you still see the old messages of room 1?',
        'You have been in room 2 for a while. Why do new messages from room 1 still appear?',
        'The connection is open. Why does the screen still say "Connecting..."?',
        'Why does the input lose focus after you type one letter?',
        'What happens if you click "Send" right after opening the room?',
      ],
    },
    language: 'tsx',
    code: `import { useEffect, useRef, useState, type SubmitEvent } from 'react'

interface ChatMessage {
  id: number
  author: string
  text: string
  sentAt: Date
}

interface ChatRoomProps {
  roomId: number
}

export function ChatRoom({ roomId }: ChatRoomProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const socketRef = useRef<WebSocket>(null)
  const isConnectedRef = useRef(false)

  useEffect(() => {
    const socket = new WebSocket(\`wss://chat.example.com/rooms/\${roomId}\`)
    socketRef.current = socket

    socket.onopen = () => {
      isConnectedRef.current = true
    }
    socket.onclose = () => {
      isConnectedRef.current = false
    }
    socket.onmessage = (event) => {
      const newMessage = JSON.parse(event.data) as ChatMessage
      setMessages([...messages, newMessage])
    }
  }, [roomId])

  function sendMessage(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = draft.trim()
    if (!text) {
      return
    }

    socketRef.current?.send(JSON.stringify({ text }))
    setDraft('')
  }

  function MessageForm() {
    return (
      <form onSubmit={sendMessage}>
        <input
          aria-label="Message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit">Send</button>
      </form>
    )
  }

  return (
    <section>
      <h2>Room {roomId}</h2>
      <p>{isConnectedRef.current ? 'Connected' : 'Connecting...'}</p>

      <ul>
        {messages.map((message) => (
          <li key={message.id}>
            <strong>{message.author}</strong> {message.sentAt.toLocaleTimeString()}
            <p>{message.text}</p>
          </li>
        ))}
      </ul>

      <MessageForm />
    </section>
  )
}`,
  },
  {
    id: 'appointment-booking',
    group: FULL_STACK,
    title: 'AppointmentBooking (React + .NET)',
    prompt: {
      vi: 'Trang đặt lịch khám này gồm API C# và component React. Từng bên đọc riêng thì có vẻ ổn, không bên nào có lỗi compile, nhưng ghép lại có ít nhất 8 lỗi. Với mỗi lỗi, hãy tìm dòng gây lỗi ở cả hai bên, giải thích vì sao và nêu cách sửa:',
      en: 'This appointment page has a C# API and a React component. Each side looks fine on its own and neither has compile errors, but together they have at least 8 bugs. For each bug, find the lines that cause it on both sides, explain why, and say how to fix it:',
    },
    context: {
      vi: [
        'ASP.NET Core với cấu hình JSON mặc định, EF Core, SQL Server lưu DateTime bằng cột datetime2',
        'React 19, frontend và API cùng một domain',
        'Người dùng ở Việt Nam (UTC+7)',
        'idGenerator sinh id có 19 chữ số, không trùng nhau',
        'Phần đăng nhập và phân quyền đã được lược bỏ, không tính là lỗi',
      ],
      en: [
        'ASP.NET Core with the default JSON settings, EF Core, SQL Server stores DateTime in datetime2 columns',
        'React 19, the frontend and the API are on the same domain',
        'The users are in Vietnam (UTC+7)',
        'idGenerator creates unique ids with 19 digits',
        'Login and access control are left out and do not count as bugs',
      ],
    },
    hints: {
      vi: [
        'Chọn bác sĩ số 2, vì sao vẫn thấy lịch của mọi bác sĩ?',
        'Đặt lịch lúc 15:00, vì sao trang ghi là đặt lúc 8:00?',
        'Chọn ngày 30, vì sao lịch được lưu vào ngày 29?',
        'Lịch đã hủy rồi, vì sao vẫn còn nút "Cancel"?',
        'Một bệnh nhân không nhập ghi chú, vì sao cả trang bị lỗi?',
        'Vì sao bấm "Cancel" lại báo không tìm thấy lịch, dù lịch đang hiện trên màn hình?',
        'Lịch đã lưu vào database, vì sao trang vẫn báo không đặt được?',
        'Nhập sai số điện thoại, API có trả về lỗi, vì sao form không hiện gì?',
      ],
      en: [
        'You pick doctor 2. Why do you still see the appointments of every doctor?',
        'You book at 15:00. Why does the page say it was booked at 8:00?',
        'You pick the 30th. Why is the appointment saved for the 29th?',
        'The appointment is already cancelled. Why is the "Cancel" button still there?',
        'One patient leaves the note empty. Why does the whole page crash?',
        'Why does clicking "Cancel" say the appointment was not found, although it is on the screen?',
        'The appointment is in the database. Why does the page still say it could not be booked?',
        'The phone number is wrong and the API returns an error. Why does the form show nothing?',
      ],
    },
    csharpCode: `public enum AppointmentStatus
{
    Booked,
    Cancelled
}

public class Appointment
{
    [DatabaseGenerated(DatabaseGeneratedOption.None)]
    public long Id { get; set; }
    public int DoctorId { get; set; }
    public string PatientName { get; set; } = "";
    public string PhoneNumber { get; set; } = "";
    public string? Note { get; set; }
    public DateTime AppointmentDate { get; set; }
    public AppointmentStatus Status { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class BookAppointmentRequest
{
    public int DoctorId { get; set; }

    [Required]
    public string PatientName { get; set; } = "";

    [RegularExpression(@"^0\\d{9}$", ErrorMessage = "The phone number must have 10 digits and start with 0.")]
    public string PhoneNumber { get; set; } = "";

    public string? Note { get; set; }
    public DateTime AppointmentDate { get; set; }
}

[ApiController]
[Route("api/appointments")]
public class AppointmentsController(ClinicDbContext database, IIdGenerator idGenerator) : ControllerBase
{
    [HttpGet]
    public async Task<List<Appointment>> GetAppointments(int? doctorId)
    {
        return await database.Appointments
            .Where(appointment => doctorId == null || appointment.DoctorId == doctorId)
            .OrderBy(appointment => appointment.AppointmentDate)
            .ToListAsync();
    }

    [HttpPost]
    public async Task<IActionResult> BookAppointment(BookAppointmentRequest request)
    {
        var appointment = new Appointment
        {
            Id = idGenerator.NextId(),
            DoctorId = request.DoctorId,
            PatientName = request.PatientName,
            PhoneNumber = request.PhoneNumber,
            Note = request.Note,
            AppointmentDate = request.AppointmentDate.Date,
            Status = AppointmentStatus.Booked,
            CreatedAt = DateTime.UtcNow
        };

        database.Appointments.Add(appointment);
        await database.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{appointmentId:long}")]
    public async Task<IActionResult> CancelAppointment(long appointmentId)
    {
        var appointment = await database.Appointments.FindAsync(appointmentId);
        if (appointment is null)
        {
            return NotFound();
        }

        appointment.Status = AppointmentStatus.Cancelled;
        await database.SaveChangesAsync();
        return NoContent();
    }
}`,
    language: 'tsx',
    code: `import { useEffect, useState, type SubmitEvent } from 'react'

interface Appointment {
  id: number
  patientName: string
  note: string
  appointmentDate: string
  status: 'Booked' | 'Cancelled'
  createdAt: string
}

interface ValidationProblem {
  errors: { patientName?: string[]; phoneNumber?: string[] }
}

interface AppointmentBookingProps {
  doctorId: number
}

export function AppointmentBooking({ doctorId }: AppointmentBookingProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [reloadCount, setReloadCount] = useState(0)
  const [phoneNumberError, setPhoneNumberError] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isCurrent = true

    async function loadAppointments() {
      try {
        const response = await fetch(\`/api/appointments?doctor=\${doctorId}\`)
        const loadedAppointments = (await response.json()) as Appointment[]
        if (isCurrent) {
          setAppointments(loadedAppointments)
        }
      } catch {
        if (isCurrent) {
          setErrorMessage('Could not load the appointments.')
        }
      }
    }

    loadAppointments()
    return () => {
      isCurrent = false
    }
  }, [doctorId, reloadCount])

  async function bookAppointment(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setPhoneNumberError('')
    setErrorMessage('')

    const formData = new FormData(event.currentTarget)
    const appointmentDate = new Date(\`\${formData.get('appointmentDate')}T00:00\`)
    const request = {
      doctorId,
      patientName: formData.get('patientName'),
      phoneNumber: formData.get('phoneNumber'),
      note: formData.get('note') || null,
      appointmentDate,
    }

    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      })
      if (response.status === 400) {
        const problem = (await response.json()) as ValidationProblem
        setPhoneNumberError(problem.errors.phoneNumber?.[0] ?? '')
        return
      }

      const newAppointment = (await response.json()) as Appointment
      setAppointments((current) => [...current, newAppointment])
    } catch {
      setErrorMessage('Could not book the appointment.')
    }
  }

  async function cancelAppointment(appointmentId: number) {
    setErrorMessage('')
    const response = await fetch(\`/api/appointments/\${appointmentId}\`, { method: 'DELETE' })
    if (!response.ok) {
      setErrorMessage('The appointment was not found.')
      return
    }

    setReloadCount((current) => current + 1)
  }

  return (
    <section>
      <form onSubmit={bookAppointment}>
        <input name="patientName" aria-label="Patient name" required />
        <input name="phoneNumber" aria-label="Phone number" required />
        {phoneNumberError && <p role="alert">{phoneNumberError}</p>}
        <input name="appointmentDate" aria-label="Date" type="date" required />
        <input name="note" aria-label="Note" />
        <button type="submit">Book</button>
      </form>
      {errorMessage && <p role="alert">{errorMessage}</p>}

      <ul>
        {appointments.map((appointment) => (
          <li key={appointment.id}>
            <strong>{appointment.patientName}</strong>
            <p>Date: {new Date(appointment.appointmentDate).toLocaleDateString()}</p>
            <p>Booked at: {new Date(appointment.createdAt).toLocaleString()}</p>
            {appointment.note.trim() !== '' && <p>Note: {appointment.note}</p>}
            {appointment.status === 'Cancelled' ? (
              <p>Cancelled</p>
            ) : (
              <button type="button" onClick={() => cancelAppointment(appointment.id)}>
                Cancel
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}`,
  },
  {
    id: 'product-reviews',
    group: FULL_STACK,
    title: 'ProductReviews (Security, React + .NET)',
    prompt: {
      vi: 'Bài này về bảo mật trong trình duyệt. Trang đánh giá sản phẩm gồm API C# và component React, chạy đúng với người dùng bình thường, nhưng có ít nhất 8 lỗ hổng. Với mỗi lỗ hổng, hãy tìm dòng gây lỗi ở API, ở React hoặc ở cả hai, nêu kẻ tấn công làm được gì và cách sửa:',
      en: 'This one is about security in the browser. The product review page has a C# API and React components. It works for normal users, but has at least 8 security holes. For each one, find the line that causes it in the API, in React or in both, say what an attacker can do, and how to fix it:',
    },
    context: {
      vi: [
        'ASP.NET Core, EF Core và React 19 (Vite). Frontend ở https://shop.example.com, API ở https://api.example.com',
        'API đăng nhập (POST api/login) đã được lược bỏ. Nó kiểm tra mật khẩu, giới hạn số lần thử và đặt cookie "login"',
        'Khách được viết chữ đậm, chữ nghiêng trong đánh giá, nên content là HTML',
        'Khung chat hỗ trợ ở https://chat.example.net gửi { type: "get-profile" } để hỏi tên và email của khách',
        'Dịch vụ dịch thuật tính tiền công ty theo số chữ, và nhận ra công ty qua API key',
        'Email quên mật khẩu được gửi đến địa chỉ trong Customer.Email',
      ],
      en: [
        'ASP.NET Core, EF Core and React 19 (Vite). The frontend is at https://shop.example.com, the API is at https://api.example.com',
        'The login API (POST api/login) is left out. It checks the password, limits the number of attempts and sets the "login" cookie',
        'Customers may use bold and italic text in a review, so content is HTML',
        'The support chat frame at https://chat.example.net sends { type: "get-profile" } to ask for the customer\'s name and email',
        'The translation service charges the company per word, and knows the company by its API key',
        'Password reset emails are sent to the address in Customer.Email',
      ],
    },
    hints: {
      vi: [
        'Tôi gửi đánh giá có nội dung <img src="x" onerror="alert(1)"> thì những người mở trang này thấy gì?',
        'Tôi gửi cho bạn link https://shop.example.com/login?returnUrl=https://shop-example.net/login. Đăng nhập xong, bạn đến đâu?',
        'Bạn đã đăng nhập, rồi mở một trang web lạ. Code JavaScript trên trang đó đọc được gì từ API?',
        'Một trang web lạ chứa form ẩn, tự gửi đến api/profile/email. Vì sao tài khoản của bạn bị chiếm, dù trang đó không cần chạy fetch?',
        'Kẻ tấn công chạy được một đoạn script trên trang, vì sao hắn dùng được tài khoản của bạn từ máy của hắn?',
        'Một trang web lạ mở shop.example.com trong cửa sổ mới rồi gửi cho nó { type: "get-profile" }. Ai nhận được câu trả lời?',
        'Vì sao hóa đơn dịch thuật tháng này tăng 100 lần, dù số khách không đổi?',
        'Form chỉ cho chọn 1 đến 5 sao, vì sao điểm trung bình của sản phẩm lại là 502?',
      ],
      en: [
        'I send a review with the content <img src="x" onerror="alert(1)">. What do people who open this page see?',
        'I send you the link https://shop.example.com/login?returnUrl=https://shop-example.net/login. Where are you after logging in?',
        'You are logged in and open a strange website. What can the JavaScript on that site read from the API?',
        'A strange website has a hidden form that sends itself to api/profile/email. Why do you lose your account, although that site never needs to call fetch?',
        'An attacker gets one script to run on the page. Why can they use your account from their own computer?',
        'A strange website opens shop.example.com in a new window and sends it { type: "get-profile" }. Who gets the answer?',
        'Why is the translation bill 100 times higher this month, although the number of customers is the same?',
        'The form only allows 1 to 5 stars. Why is the average for this product 502?',
      ],
    },
    csharpCode: `// Program.cs
var builder = WebApplication.CreateBuilder(args);
var connectionString = builder.Configuration.GetConnectionString("Shop");

builder.Services.AddControllers();
builder.Services.AddDbContext<ShopDbContext>(options => options.UseSqlServer(connectionString));
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy => policy
        .SetIsOriginAllowed(origin => true)
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials());
});
builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "login";
        options.Cookie.Domain = "example.com";
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.None;
        options.Cookie.HttpOnly = false;
    });

var app = builder.Build();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
}

public class Review
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string AuthorName { get; set; } = "";
    public int Stars { get; set; }
    public string Content { get; set; } = "";
}

public class ShopDbContext(DbContextOptions<ShopDbContext> options) : DbContext(options)
{
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Review> Reviews => Set<Review>();
}

public record AddReviewRequest(int Stars, [Required, MaxLength(2000)] string Content);
public record ProfileResponse(string Name, string Email);

[ApiController]
[Route("api/products/{productId:int}/reviews")]
public class ReviewsController(ShopDbContext database) : ControllerBase
{
    private int CurrentCustomerId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<List<Review>> GetReviews(int productId)
    {
        return await database.Reviews
            .Where(review => review.ProductId == productId)
            .OrderByDescending(review => review.Id)
            .Take(50)
            .ToListAsync();
    }

    [HttpPost]
    [Authorize]
    public async Task<ActionResult<Review>> AddReview(int productId, AddReviewRequest request)
    {
        var customer = await database.Customers.SingleAsync(candidate => candidate.Id == CurrentCustomerId);
        var newReview = new Review
        {
            ProductId = productId,
            AuthorName = customer.Name,
            Stars = request.Stars,
            Content = request.Content
        };
        database.Reviews.Add(newReview);
        await database.SaveChangesAsync();
        return newReview;
    }
}

[ApiController]
[Authorize]
[Route("api/profile")]
public class ProfileController(ShopDbContext database) : ControllerBase
{
    private int CurrentCustomerId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<ProfileResponse> GetProfile()
    {
        var customer = await database.Customers.SingleAsync(candidate => candidate.Id == CurrentCustomerId);
        return new ProfileResponse(customer.Name, customer.Email);
    }

    [HttpPost("email")]
    public async Task<IActionResult> ChangeEmail([FromForm, Required, EmailAddress] string newEmail)
    {
        var customer = await database.Customers.SingleAsync(candidate => candidate.Id == CurrentCustomerId);
        customer.Email = newEmail;
        await database.SaveChangesAsync();
        return NoContent();
    }
}`,
    language: 'tsx',
    code: `import { useEffect, useState, type SubmitEvent } from 'react'

const API_URL = 'https://api.example.com/api'
const TRANSLATE_URL = 'https://translate.example.net/v1/translate'
const TRANSLATE_API_KEY = import.meta.env.VITE_TRANSLATE_API_KEY

interface Review {
  id: number
  authorName: string
  stars: number
  content: string
}

interface Profile {
  name: string
  email: string
}

interface ProductReviewsProps {
  productId: number
}

export function LoginPage() {
  const [errorMessage, setErrorMessage] = useState('')

  async function logIn(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const response = await fetch(\`\${API_URL}/login\`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    })
    if (!response.ok) {
      setErrorMessage('The email or password is wrong.')
      return
    }

    const searchParameters = new URLSearchParams(window.location.search)
    const returnUrl = searchParameters.get('returnUrl') ?? '/'
    window.location.assign(returnUrl)
  }

  return (
    <form onSubmit={logIn}>
      <input name="email" aria-label="Email" type="email" required />
      <input name="password" aria-label="Password" type="password" required />
      <button type="submit">Log in</button>
      {errorMessage && <p role="alert">{errorMessage}</p>}
    </form>
  )
}

export function ProductReviews({ productId }: ProductReviewsProps) {
  const [reviews, setReviews] = useState<Review[]>([])
  const [profile, setProfile] = useState<Profile | null>(null)
  const [translation, setTranslation] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let isCurrent = true

    async function loadPage() {
      const reviewsResponse = await fetch(\`\${API_URL}/products/\${productId}/reviews\`)
      const loadedReviews = (await reviewsResponse.json()) as Review[]
      if (isCurrent) {
        setReviews(loadedReviews)
      }

      const profileResponse = await fetch(\`\${API_URL}/profile\`, { credentials: 'include' })
      if (profileResponse.ok && isCurrent) {
        const loadedProfile = (await profileResponse.json()) as Profile
        setProfile(loadedProfile)
      }
    }

    loadPage().catch(() => setMessage('Could not load the page.'))
    return () => {
      isCurrent = false
    }
  }, [productId])

  useEffect(() => {
    function sendProfileToSupportChat(event: MessageEvent) {
      if (event.data?.type !== 'get-profile') {
        return
      }

      const reply = { type: 'profile', profile }
      event.source?.postMessage(reply, { targetOrigin: event.origin })
    }

    window.addEventListener('message', sendProfileToSupportChat)
    return () => window.removeEventListener('message', sendProfileToSupportChat)
  }, [profile])

  async function addReview(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const stars = Number(formData.get('stars'))
    if (stars < 1 || stars > 5) {
      setMessage('Please choose 1 to 5 stars.')
      return
    }

    const response = await fetch(\`\${API_URL}/products/\${productId}/reviews\`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stars, content: formData.get('content') }),
    })
    if (!response.ok) {
      setMessage('Could not save the review.')
      return
    }

    const newReview = (await response.json()) as Review
    setReviews((current) => [newReview, ...current])
  }

  async function changeEmail(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const response = await fetch(\`\${API_URL}/profile/email\`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    })
    setMessage(response.ok ? 'Your email was changed.' : 'Could not change the email.')
  }

  async function translateReview(review: Review) {
    const response = await fetch(TRANSLATE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: \`Bearer \${TRANSLATE_API_KEY}\`,
      },
      body: JSON.stringify({ text: review.content }),
    })
    const result = (await response.json()) as { translatedText: string }
    setTranslation(result.translatedText)
  }

  const totalStars = reviews.reduce((total, review) => total + review.stars, 0)
  const averageStars = reviews.length > 0 ? totalStars / reviews.length : 0

  return (
    <section>
      <h2>Reviews: {averageStars.toFixed(1)} of 5 stars</h2>
      {message && <p role="alert">{message}</p>}
      {translation && <p>Translation: {translation}</p>}

      <ul>
        {reviews.map((review) => (
          <li key={review.id}>
            <strong>{review.authorName}</strong>: {review.stars} stars
            <div dangerouslySetInnerHTML={{ __html: review.content }} />
            <button type="button" onClick={() => translateReview(review)}>Translate</button>
          </li>
        ))}
      </ul>

      {profile && (
        <>
          <form onSubmit={addReview}>
            <input name="stars" aria-label="Stars" type="number" min="1" max="5" required />
            <textarea name="content" aria-label="Review" maxLength={2000} required />
            <button type="submit">Send review</button>
          </form>
          <form onSubmit={changeEmail}>
            <input name="newEmail" aria-label="New email" type="email" required />
            <button type="submit">Change email</button>
          </form>
        </>
      )}

      <iframe src="https://chat.example.net" title="Support chat" />
    </section>
  )
}`,
  },
  {
    id: 'micro-frontend',
    group: 'Frontend',
    title: 'MicroFrontend (React + Module Federation)',
    prompt: {
      vi: 'Trang bán hàng này gồm 2 app React của 2 team: shell (khung trang, menu) và checkout (thanh toán). Mỗi team chạy riêng app của mình đều ổn, nhưng ghép lại có ít nhất 8 lỗi. Với mỗi lỗi, hãy tìm dòng gây lỗi, giải thích vì sao chạy riêng không thấy và nêu cách sửa:',
      en: 'This shop has 2 React apps from 2 teams: shell (page frame, menu) and checkout (payment). Each app works when its team runs it alone, but together they have at least 8 bugs. For each bug, find the line that causes it, explain why it does not show when the app runs alone, and say how to fix it:',
    },
    context: {
      vi: [
        'React 19, TypeScript, Webpack 5 Module Federation. Hai team deploy riêng',
        'shell ở https://shop.example.com, checkout ở https://checkout.example.com',
        'API của checkout ở https://checkout.example.com/api, đã cho phép shell gọi (CORS)',
        'Phần loader, file index.ts (chỉ gọi import("./bootstrap")) và khai báo kiểu cho checkout/CheckoutPage đã được lược bỏ',
        'Người dùng luôn mở trang qua shell',
      ],
      en: [
        'React 19, TypeScript, Webpack 5 Module Federation. The two teams deploy separately',
        'shell is at https://shop.example.com, checkout is at https://checkout.example.com',
        'The checkout API is at https://checkout.example.com/api and already allows calls from shell (CORS)',
        'The loaders, the index.ts files (they only call import("./bootstrap")) and the type declaration of checkout/CheckoutPage are left out',
        'Users always open the site through shell',
      ],
    },
    hints: {
      vi: [
        'Vì sao trình duyệt tìm các file JavaScript của checkout ở shop.example.com và nhận lỗi 404?',
        'File đã tải đủ, vì sao trang thanh toán báo "Cannot read properties of null (reading \'useState\')"?',
        'Server của checkout bị sập, vì sao cả menu và trang chủ cũng biến mất?',
        'Vì sao giỏ hàng luôn báo không tải được, dù API của checkout vẫn chạy?',
        'Mở trang thanh toán, vì sao các nút trên menu của shell cũng đổi màu cam?',
        'Xóa một món khỏi giỏ, vì sao số bên cạnh chữ "Cart" biến mất?',
        'Đang dùng giao diện tối, nhập địa chỉ rồi tải lại trang, vì sao giao diện về lại sáng?',
        'Đặt hàng xong, URL đã là /orders, vì sao màn hình vẫn là trang thanh toán?',
      ],
      en: [
        'Why does the browser look for the JavaScript files of checkout on shop.example.com and get a 404?',
        'All files are loaded. Why does the checkout page fail with "Cannot read properties of null (reading \'useState\')"?',
        'The checkout server is down. Why do the menu and the home page disappear too?',
        'Why does the cart always say it could not be loaded, although the checkout API is running?',
        'You open the checkout page. Why do the menu buttons of shell turn orange too?',
        'You remove one item from the cart. Why does the number next to "Cart" disappear?',
        'You use the dark theme, type an address and reload the page. Why is the theme light again?',
        'The order is placed and the URL is /orders. Why does the screen still show the checkout page?',
      ],
    },
    language: 'tsx',
    code: `// ===== shell/webpack.config.js =====
const { ModuleFederationPlugin } = require('webpack').container

module.exports = {
  entry: './src/index.ts',
  output: { publicPath: '/' },
  plugins: [
    new ModuleFederationPlugin({
      name: 'shell',
      remotes: {
        checkout: 'checkout@https://checkout.example.com/remoteEntry.js',
      },
      shared: {
        react: { singleton: true },
        'react-dom': { singleton: true },
      },
    }),
  ],
}

// ===== checkout/webpack.config.js =====
const { ModuleFederationPlugin } = require('webpack').container

module.exports = {
  entry: './src/index.ts',
  output: { publicPath: '/' },
  plugins: [
    new ModuleFederationPlugin({
      name: 'checkout',
      filename: 'remoteEntry.js',
      exposes: {
        './CheckoutPage': './src/CheckoutPage.tsx',
      },
    }),
  ],
}

// ===== shell/src/Shell.tsx =====
import { Suspense, lazy, useEffect, useState } from 'react'

const CheckoutPage = lazy(() => import('checkout/CheckoutPage'))

interface CartChangedDetail {
  count: number
}

function readSavedTheme(): string {
  const savedSettings = localStorage.getItem('settings')
  const settings = savedSettings ? JSON.parse(savedSettings) : {}
  return settings.theme ?? 'light'
}

export function Shell() {
  const [path, setPath] = useState(window.location.pathname)
  const [theme, setTheme] = useState(readSavedTheme)
  const [cartCount, setCartCount] = useState(0)

  useEffect(() => {
    function handlePopState() {
      setPath(window.location.pathname)
    }

    function handleCartChanged(event: Event) {
      const cartChangedEvent = event as CustomEvent<CartChangedDetail>
      setCartCount(cartChangedEvent.detail.count)
    }

    window.addEventListener('popstate', handlePopState)
    window.addEventListener('cart-changed', handleCartChanged)
    return () => {
      window.removeEventListener('popstate', handlePopState)
      window.removeEventListener('cart-changed', handleCartChanged)
    }
  }, [])

  function openPage(newPath: string) {
    window.history.pushState(null, '', newPath)
    setPath(newPath)
  }

  function toggleTheme() {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    localStorage.setItem('settings', JSON.stringify({ theme: newTheme }))
  }

  return (
    <div className={theme}>
      <nav>
        <button type="button" onClick={() => openPage('/')}>Home</button>
        <button type="button" onClick={() => openPage('/checkout')}>Checkout</button>
        <button type="button" onClick={toggleTheme}>Change theme</button>
        <span>Cart: {cartCount}</span>
      </nav>

      {path === '/' && <h1>Welcome</h1>}
      {path === '/orders' && <h1>Your orders</h1>}
      {path === '/checkout' && (
        <Suspense fallback={<p>Loading...</p>}>
          <CheckoutPage />
        </Suspense>
      )}
    </div>
  )
}

// ===== checkout/src/CheckoutPage.tsx =====
import { useEffect, useState } from 'react'

interface CartItem {
  productId: number
  name: string
}

const pageStyles = \`
  button { background: orange; }
  .cart-item { display: flex; }
\`

function readSavedAddress(): string {
  const savedSettings = localStorage.getItem('settings')
  const settings = savedSettings ? JSON.parse(savedSettings) : {}
  return settings.address ?? ''
}

export default function CheckoutPage() {
  const [items, setItems] = useState<CartItem[]>([])
  const [address, setAddress] = useState(readSavedAddress)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    async function loadCart() {
      try {
        const response = await fetch('/api/cart')
        const loadedItems = (await response.json()) as CartItem[]
        setItems(loadedItems)
      } catch {
        setErrorMessage('Could not load the cart.')
      }
    }

    loadCart()
  }, [])

  function changeAddress(newAddress: string) {
    setAddress(newAddress)
    localStorage.setItem('settings', JSON.stringify({ address: newAddress }))
  }

  function removeItem(productId: number) {
    const remainingItems = items.filter((item) => item.productId !== productId)
    setItems(remainingItems)

    const detail = { itemCount: remainingItems.length }
    window.dispatchEvent(new CustomEvent('cart-changed', { detail }))
  }

  async function placeOrder() {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, address }),
    })
    if (!response.ok) {
      setErrorMessage('Could not place the order.')
      return
    }

    window.history.pushState(null, '', '/orders')
  }

  return (
    <main>
      <style>{pageStyles}</style>
      <h1>Checkout</h1>
      {errorMessage && <p role="alert">{errorMessage}</p>}

      {items.map((item) => (
        <div key={item.productId} className="cart-item">
          {item.name}
          <button type="button" onClick={() => removeItem(item.productId)}>
            Remove {item.name}
          </button>
        </div>
      ))}

      <label>
        Address
        <input value={address} onChange={(event) => changeAddress(event.target.value)} />
      </label>
      <button type="button" onClick={placeOrder}>Place order</button>
    </main>
  )
}`,
  },
  {
    id: 'order-board',
    group: 'Frontend',
    title: 'OrderBoard (Angular + TypeScript)',
    prompt: {
      vi: 'Component xem đơn hàng của kho này không có lỗi TypeScript nhưng có ít nhất 7 lỗi. Với mỗi lỗi, hãy tìm dòng gây lỗi, giải thích vì sao và nêu cách sửa:',
      en: 'This warehouse order component has no TypeScript errors but has at least 7 bugs. For each bug, find the line that causes it, explain why, and say how to fix it:',
    },
    context: {
      vi: [
        'Angular 22, standalone component, không dùng zone.js, change detection mặc định (OnPush)',
        'Component cha đổi warehouseId khi người dùng chọn kho khác',
        'Danh sách tự làm mới mỗi 30 giây',
        'API trả về mảng Order khi thành công, thỉnh thoảng trả lỗi 500',
        'Request gửi trước có thể trả lời sau',
      ],
      en: [
        'Angular 22, standalone component, no zone.js, default change detection (OnPush)',
        'The parent changes warehouseId when the user picks another warehouse',
        'The list refreshes itself every 30 seconds',
        'The API returns an array of Order on success, and sometimes returns a 500 error',
        'A request that was sent first can be answered last',
      ],
    },
    hints: {
      vi: [
        'Đổi sang kho khác, vì sao danh sách vẫn là của kho cũ, đến lần làm mới sau mới đổi?',
        'Tìm "an" rồi tìm "anh", vì sao đôi khi lại ra kết quả của "an"?',
        'Server lỗi một lần, vì sao sau đó gõ từ khóa khác thì không tìm ngay nữa?',
        'Tải đơn hàng bị lỗi, vì sao thông báo lỗi không hiện ra ngay?',
        'Mở rồi rời trang này 5 lần, vì sao request vẫn được gửi đều?',
        'Đơn đã hiện "Packed", vì sao số đơn đã đóng gói không tăng?',
        'Vì sao đơn vừa đánh dấu "Packed" lại trở về như cũ sau lần làm mới?',
      ],
      en: [
        'You pick another warehouse. Why does the list still show the old one until the next refresh?',
        'You search for "an" and then "anh". Why do you sometimes get the results for "an"?',
        'The server fails once. Why does typing another keyword no longer search right away?',
        'Loading the orders fails. Why does the error message not show right away?',
        'You open and leave this page 5 times. Why do requests keep being sent?',
        'The order already says "Packed". Why does the number of packed orders not go up?',
        'You just marked an order as packed. Why does it go back after the next refresh?',
      ],
    },
    language: 'tsx',
    code: `import { HttpClient } from '@angular/common/http'
import { Component, OnInit, computed, inject, input, signal } from '@angular/core'
import { BehaviorSubject, EMPTY, catchError, debounceTime, interval, mergeMap } from 'rxjs'

interface Order {
  id: number
  customerName: string
  isPacked: boolean
}

@Component({
  selector: 'app-order-board',
  template: \`
    <h2>Warehouse {{ warehouseId() }}</h2>
    <input aria-label="Search orders" (input)="search($event)" />

    @if (errorMessage) {
      <p role="alert">{{ errorMessage }}</p>
    }
    <p>{{ packedCount() }} of {{ orders().length }} orders packed</p>

    <ul>
      @for (order of orders(); track order.id) {
        <li>
          {{ order.customerName }}
          @if (order.isPacked) {
            <strong>Packed</strong>
          } @else {
            <button type="button" (click)="markAsPacked(order)">Mark as packed</button>
          }
        </li>
      }
    </ul>
  \`,
})
export class OrderBoard implements OnInit {
  private readonly http = inject(HttpClient)
  private readonly keywords = new BehaviorSubject('')

  readonly warehouseId = input.required<number>()
  readonly orders = signal<Order[]>([])
  readonly packedCount = computed(() => this.orders().filter((order) => order.isPacked).length)
  errorMessage = ''

  ngOnInit() {
    this.keywords
      .pipe(
        debounceTime(300),
        mergeMap((keyword) => this.fetchOrders(keyword)),
        catchError(() => {
          this.errorMessage = 'Could not load the orders.'
          return EMPTY
        }),
      )
      .subscribe((orders) => this.orders.set(orders))

    interval(30_000)
      .pipe(mergeMap(() => this.fetchOrders(this.keywords.value)))
      .subscribe((orders) => this.orders.set(orders))
  }

  search(event: Event) {
    const searchInput = event.target as HTMLInputElement
    this.keywords.next(searchInput.value)
  }

  markAsPacked(order: Order) {
    order.isPacked = true
    this.orders.set(this.orders())
    this.http.post(\`/api/orders/\${order.id}/pack\`, {})
  }

  private fetchOrders(keyword: string) {
    const url = \`/api/warehouses/\${this.warehouseId()}/orders\`
    return this.http.get<Order[]>(url, { params: { keyword } })
  }
}`,
  },
  {
    id: 'shop-deploy',
    group: 'DevOps',
    title: 'ShopDeploy (Docker, GitHub Actions)',
    prompt: {
      vi: 'Bài này về Docker và CI/CD. Dockerfile và workflow này build được và đưa API lên server, nhưng có ít nhất 8 lỗi. Với mỗi lỗi, hãy tìm dòng gây lỗi, nêu hậu quả thực tế và cách sửa:',
      en: 'This one is about Docker and CI/CD. This Dockerfile and workflow build the API and put it on the server, but have at least 8 bugs. For each bug, find the line that causes it, say what really happens because of it, and how to fix it:',
    },
    context: {
      vi: [
        'API Node.js viết bằng TypeScript, npm start chạy lệnh node dist/server.js',
        'NPM_TOKEN dùng để tải các thư viện nội bộ của công ty. Khi chạy, API không cần token này',
        'Nhiều team và đối tác bên ngoài tải được image từ registry.example.com',
        'Runner là máy của công ty, giữ lại cache của Docker giữa các lần chạy, và đã đăng nhập sẵn vào registry và server',
        'File .dockerignore đã bỏ qua node_modules, .git và .env',
        'Khi nhận SIGTERM, server.js xử lý nốt các request đang chạy rồi mới thoát',
        'Cửa hàng chấp nhận API dừng vài giây mỗi lần deploy',
      ],
      en: [
        'A Node.js API written in TypeScript. npm start runs node dist/server.js',
        'NPM_TOKEN is used to download the private libraries of the company. The running API does not need it',
        'Many teams and outside partners can pull images from registry.example.com',
        'The runner is a company machine. It keeps the Docker cache between runs and is already logged in to the registry and the server',
        'The .dockerignore file already skips node_modules, .git and .env',
        'When it gets SIGTERM, server.js finishes the running requests and then exits',
        'The shop accepts that the API stops for a few seconds on each deploy',
      ],
    },
    hints: {
      vi: [
        'File .npmrc đã bị xóa bằng RUN rm, vì sao đối tác tải image về vẫn lấy được NPM_TOKEN?',
        'Kẻ tấn công chạy được lệnh trong container qua một lỗ hổng của API. Họ có quyền của user nào?',
        'Code chạy thật chỉ vài MB, vì sao image nặng hơn 1 GB? Trong image có gì mà API không cần?',
        'Chỉ sửa một dòng code, vì sao mỗi lần build vẫn mất 5 phút để tải lại mọi thư viện?',
        'Không ai sửa code hay thư viện, vì sao bản build hôm nay lỗi, còn hôm qua vẫn chạy?',
        'npm test fail, vì sao bản lỗi vẫn lên server?',
        'Bản mới bị lỗi, bạn muốn quay về bản hôm qua. Bạn chạy lại image nào?',
        'Vì sao docker stop luôn phải chờ đủ 10 giây, rồi các request đang chạy vẫn bị ngắt?',
      ],
      en: [
        'The .npmrc file is deleted with RUN rm. Why can a partner who pulls the image still get NPM_TOKEN?',
        'An attacker can run commands in the container through a security hole in the API. Which user\'s permissions do they have?',
        'The code that runs is only a few MB. Why is the image more than 1 GB? What is in it that the API does not need?',
        'You change only one line of code. Why does each build still spend 5 minutes downloading every library again?',
        'Nobody changed the code or the libraries. Why does the build fail today, when it worked yesterday?',
        'npm test fails. Why does the broken version still reach the server?',
        'The new version is broken and you want to go back to yesterday\'s version. Which image do you run?',
        'Why does docker stop always wait the full 10 seconds, and then still cut off the running requests?',
      ],
    },
    language: 'yaml',
    code: `# ===== Dockerfile =====
FROM node:latest
WORKDIR /app

ARG NPM_TOKEN
COPY . .
RUN echo "//npm.example.com/:_authToken=$NPM_TOKEN" > .npmrc
RUN npm ci
RUN rm .npmrc
RUN npm run build

EXPOSE 3000
CMD npm start

# ===== .github/workflows/deploy.yml =====
name: Deploy shop API

on:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: deploy

env:
  IMAGE: registry.example.com/shop-api:latest

jobs:
  test:
    runs-on: self-hosted
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          registry-url: https://npm.example.com
      - run: npm ci
        env:
          NODE_AUTH_TOKEN: \${{ secrets.NPM_TOKEN }}
      - run: npm test

  deploy:
    runs-on: self-hosted
    steps:
      - uses: actions/checkout@v7
      - name: Build the image
        run: docker build --pull --build-arg NPM_TOKEN=\${{ secrets.NPM_TOKEN }} --tag $IMAGE .
      - name: Push the image
        run: docker push $IMAGE
      - name: Restart the API on the server
        run: |
          ssh deploy@shop.example.com "
            docker pull $IMAGE
            docker stop shop-api
            docker rm shop-api
            docker run --detach --name shop-api --publish 3000:3000 --env-file /etc/shop-api.env $IMAGE
          "`,
  },
  {
    id: 'flash-sale-design',
    group: SYSTEM_DESIGN,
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
            notes: [
              {
                description: 'Vì sao cần outbox? Không thể ghi vào database và RabbitMQ trong cùng một transaction. App chết ở giữa là dữ liệu lệch nhau. Lỗi này gọi là dual write, và thứ tự nào cũng sai:',
                steps: [
                  'Lưu đơn trước, gửi message sau: lưu xong thì app chết. Đơn đã Paid nhưng kho vận không biết, khách trả tiền mà không nhận được hàng.',
                  'Gửi message trước, lưu đơn sau: gửi xong thì lưu lỗi. Kho giao hàng cho một đơn chưa được ghi nhận là đã thanh toán.',
                  'try/catch cũng không cứu được, vì app đã chết thì không còn code nào chạy.',
                ],
              },
              {
                description: 'Outbox làm thế nào? Giống như viết việc cần làm vào sổ ngay khi nhận đơn, thay vì chỉ nhớ trong đầu:',
                steps: [
                  'Ghi message vào một bảng trong cùng database, cùng một SaveChanges với đơn hàng (transaction 2 trong ví dụ bên dưới), nên cả hai cùng thành công hoặc cùng thất bại.',
                  'Job nền đọc bảng này, gửi sang RabbitMQ, được xác nhận rồi mới đánh dấu đã gửi. App chết thì message vẫn nằm trong database, lần sau job gửi tiếp.',
                  'Lợi ích thêm: RabbitMQ hỏng thì khách vẫn đặt hàng được, message chờ trong bảng đến khi RabbitMQ chạy lại.',
                ],
              },
              {
                description: 'Cái giá phải trả:',
                steps: [
                  'Có thể gửi trùng: job gửi xong nhưng chết trước khi đánh dấu thì sẽ gửi lại. Bên nhận phải chống trùng, ví dụ theo orderId (mục 6).',
                  'Trễ một chút, tùy job đọc bao lâu một lần.',
                  'Thêm việc: phải có job nền và dọn message cũ.',
                ],
              },
              { description: 'Khi nào không cần outbox? Khi mất message cũng không sao, ví dụ log hay thống kê lượt xem.' },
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
            consequence: 'SQL Server là điểm chết duy nhất (Single Point of Failure), máy hỏng là cả hệ thống dừng. Backup chưa giải quyết được việc này.',
            fix: 'dùng Always On Availability Groups:',
            fixSteps: [
              'Replica đồng bộ, tự động failover: dùng khi máy chính hỏng.',
              'Replica chỉ đọc: cho kế toán chạy báo cáo, giải quyết luôn mục 7.',
            ],
            notes: [
              {
                description: 'Backup và replica khác nhau:',
                steps: [
                  'Backup cứu dữ liệu. Server hỏng lúc 12h, restore có thể mất hàng giờ, và mất luôn các đơn phát sinh sau bản backup cuối. Flash sale coi như xong.',
                  'Replica có failover giữ hệ thống chạy tiếp. Một máy phụ luôn có dữ liệu mới, máy chính hỏng thì nó lên thay, thường trong vài chục giây.',
                ],
              },
              { description: 'Vẫn cần backup, vì replica sao chép cả lỗi. Ai đó chạy nhầm DELETE thiếu WHERE thì replica cũng mất dữ liệu ngay, chỉ backup mới cứu được.' },
              {
                description: 'Hai thuật ngữ nên dùng khi phỏng vấn. Hãy hỏi hai con số này trước khi chọn giải pháp, người phỏng vấn thích điều đó hơn là nói ngay tên công nghệ:',
                steps: [
                  'RTO: hệ thống được phép dừng tối đa bao lâu?',
                  'RPO: được phép mất tối đa bao nhiêu phút dữ liệu?',
                ],
              },
              { description: 'Trong sơ đồ, load balancer và RabbitMQ cũng chỉ có một, nên cũng cần chạy nhiều node.' },
            ],
          },
        ],
        example: {
          title: 'Gói tất cả thành một unit of work?',
          introduction: 'Không được, vì không thể rollback cổng thanh toán. Hãy chia thành 2 transaction ngắn, thanh toán nằm giữa:',
          code: `// Transaction 1: giữ hàng
await using var tx = await db.Database.BeginTransactionAsync(ct);

var updated = await db.Products
    .Where(p => p.Id == productId && p.Stock >= qty)
    .ExecuteUpdateAsync(s =>
        s.SetProperty(p => p.Stock, p => p.Stock - qty), ct);

if (updated == 0) return OrderResult.SoldOut;

db.Orders.Add(order); // Status = Pending, hết hạn sau 10 phút
await db.SaveChangesAsync(ct);
await tx.CommitAsync(ct);

// Ngoài transaction: thanh toán, idempotency key = order.Id
// Thanh toán thất bại: hủy đơn và cộng lại kho trong một transaction (Saga), không chạy transaction 2

// Transaction 2: một SaveChanges là một transaction
// Order có RowVersion: đơn vừa bị hủy thì báo DbUpdateConcurrencyException, chuyển sang hoàn tiền
order.Status = OrderStatus.Paid;
db.OutboxMessages.Add(shippingMessage);
db.EmailJobs.Add(confirmationEmail);
await db.SaveChangesAsync(ct);`,
          notes: [
            'Một job nền đọc OutboxMessages rồi gửi sang RabbitMQ.',
            'Nếu thanh toán thất bại hoặc đơn hết hạn, chạy bước bù: hủy đơn và cộng lại kho. Nếu tiền về sau khi đơn đã hủy thì hoàn tiền. Cách này gọi là Saga: không rollback được thì làm hành động ngược lại.',
            'Order cần có RowVersion. Nếu job hết hạn hủy đơn đúng lúc khách trả tiền xong, transaction 2 có thể ghi đè đơn đã hủy thành Paid, trong khi hàng đã trả về kho. Có RowVersion thì transaction 2 báo xung đột, và bạn chuyển sang hoàn tiền.',
          ],
        },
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
            notes: [
              {
                description: 'Why use an outbox? You cannot write to the database and RabbitMQ in the same transaction. If the app dies in between, the two no longer match. This is called a dual write, and either order is wrong:',
                steps: [
                  'Save the order first, then send the message: the app dies right after saving. The order is Paid but the warehouse does not know, so the customer paid and receives nothing.',
                  'Send the message first, then save the order: the save fails after sending. The warehouse ships an order that was never recorded as paid.',
                  'try/catch does not help either, because once the app is dead no code runs.',
                ],
              },
              {
                description: 'How does the outbox work? It is like writing a task in a notebook as soon as the order comes in, instead of only remembering it:',
                steps: [
                  'Write the message to a table in the same database, in the same SaveChanges as the order (transaction 2 in the example below), so both succeed or both fail.',
                  'A background job reads this table, sends to RabbitMQ, and marks the message as sent only after RabbitMQ confirms it. If the app dies, the message is still in the database and the job sends it next time.',
                  'Another benefit: if RabbitMQ is down, customers can still order. The messages wait in the table until RabbitMQ is back.',
                ],
              },
              {
                description: 'What it costs:',
                steps: [
                  'A message can be sent twice: if the job dies after sending but before marking it, it sends again. The receiver must ignore duplicates, for example by orderId (item 6).',
                  'A small delay, depending on how often the job reads the table.',
                  'More work: you need a background job, and you have to clean up old messages.',
                ],
              },
              { description: 'When do you not need an outbox? When losing a message does not matter, for example logs or view counts.' },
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
            consequence: 'SQL Server is a single point of failure: if that machine fails, the whole system stops. Backups alone do not solve this.',
            fix: 'use Always On Availability Groups:',
            fixSteps: [
              'Synchronous replica with automatic failover: takes over when the main machine fails.',
              'Read-only replica: the accounting team runs the report here, which also solves item 7.',
            ],
            notes: [
              {
                description: 'Backups and replicas are different:',
                steps: [
                  'A backup saves the data. If the server fails at 12 noon, a restore can take hours, and every order made after the last backup is lost. The flash sale is over.',
                  'A replica with failover keeps the system running. A second machine always has the latest data and takes over when the main one fails, usually within tens of seconds.',
                ],
              },
              { description: 'You still need backups, because a replica copies mistakes too. If someone runs a DELETE without a WHERE, the replica loses the data right away, and only a backup can bring it back.' },
              {
                description: 'Two terms to use in an interview. Ask for these two numbers before you choose a solution; interviewers like that more than hearing a technology name right away:',
                steps: [
                  'RTO: how long may the system be down at most?',
                  'RPO: how many minutes of data may be lost at most?',
                ],
              },
              { description: 'In the diagram there is also only one load balancer and one RabbitMQ, so they need several nodes too.' },
            ],
          },
        ],
        example: {
          title: 'Why not put everything in one unit of work?',
          introduction: 'That does not work, because the payment gateway cannot be rolled back. Split it into 2 short transactions with the payment in between:',
          code: `// Transaction 1: reserve the stock
await using var tx = await db.Database.BeginTransactionAsync(ct);

var updated = await db.Products
    .Where(p => p.Id == productId && p.Stock >= qty)
    .ExecuteUpdateAsync(s =>
        s.SetProperty(p => p.Stock, p => p.Stock - qty), ct);

if (updated == 0) return OrderResult.SoldOut;

db.Orders.Add(order); // Status = Pending, expires after 10 minutes
await db.SaveChangesAsync(ct);
await tx.CommitAsync(ct);

// Outside any transaction: payment, idempotency key = order.Id
// Payment failed: cancel the order and put the stock back in one transaction (Saga), and skip transaction 2

// Transaction 2: one SaveChanges is one transaction
// Order has a RowVersion: if it was just cancelled, this throws DbUpdateConcurrencyException, so refund instead
order.Status = OrderStatus.Paid;
db.OutboxMessages.Add(shippingMessage);
db.EmailJobs.Add(confirmationEmail);
await db.SaveChangesAsync(ct);`,
          notes: [
            'A background job reads OutboxMessages and sends them to RabbitMQ.',
            'If the payment fails or the order expires, run the compensating step: cancel the order and put the stock back. If the money arrives after the order was cancelled, refund it. This is called a Saga: when you cannot roll back, do the opposite action.',
            'Order needs a RowVersion. If the expiry job cancels the order just as the customer finishes paying, transaction 2 can overwrite the cancelled order with Paid, although the stock was already put back. With a RowVersion, transaction 2 reports a conflict and you refund the payment instead.',
          ],
        },
        priority: 'Choose the conditional stock update (item 4) and turning off payment retries (item 5): both problems are very likely under high load, both involve money, and the fixes are small enough to test in time. Also ask the accounting team not to run the report during the sale, because that needs no code change.',
      },
    },
  },
  {
    id: 'hotel-booking-design',
    group: SYSTEM_DESIGN,
    title: 'Hotel booking (System design)',
    prompt: {
      vi: 'Đây là thiết kế một hệ thống đặt phòng khách sạn, có ít nhất 10 vấn đề. Bạn đóng vai senior đang review thiết kế này. Với mỗi vấn đề, bạn nêu 3 ý ngắn: sai ở đâu, hậu quả thực tế với khách hoặc khách sạn và cách sửa.',
      en: 'This is the design of a hotel booking system, and it has at least 10 problems. You are the senior engineer reviewing the design. For each problem, give 3 short points: what is wrong, the real consequence for the guest or the hotel and how to fix it.',
    },
    context: {
      vi: [
        '2.000 khách sạn ở nhiều nước, khách đặt phòng từ khắp thế giới. Server đặt ở Việt Nam và chạy giờ Việt Nam',
        'Khách chọn một phòng cụ thể, ngày nhận phòng và ngày trả phòng. Khách trả phòng buổi trưa, khách mới nhận phòng từ 14:00 cùng ngày',
        'Các khách sạn cũng bán chính những phòng này trên các trang đặt phòng khác',
        'Yêu cầu: một phòng không bao giờ bị bán hai lần cho cùng một đêm, và khách không bị trừ tiền hai lần',
      ],
      en: [
        '2,000 hotels in many countries, with guests booking from all over the world. The servers are in Vietnam and use Vietnam time',
        'The guest picks a specific room, a check-in date and a check-out date. Guests leave at noon, and new guests can check in from 14:00 on the same day',
        'The hotels also sell these same rooms on other booking sites',
        'Requirements: a room is never sold twice for the same night, and a guest is never charged twice',
      ],
    },
    language: 'text',
    code: {
      vi: `      Web và app
            |
      Load Balancer
            |
     API x 4 server -----> Cổng thanh toán
     (kèm job nền)  <----- (webhook)
      |           |
      |           +------> Dịch vụ email
      |
  SQL Server <--- file CSV mỗi đêm ---> Trang đặt phòng khác`,
      en: `      Web and app
            |
      Load Balancer
            |
     API x 4 servers ----> Payment gateway
     (+ background  <----- (webhook)
        jobs)     |
      |           +------> Email service
      |
  SQL Server <--- CSV file every night ---> Other booking sites`,
    },
    design: {
      vi: [
        {
          description: 'Khi khách bấm "Đặt phòng", API làm lần lượt:',
          steps: [
            'Đọc các đơn đặt và các lượt giữ chỗ của phòng đó',
            'Nếu không có lượt nào trùng ngày thì thêm một lượt giữ chỗ 15 phút',
            'Chuyển khách sang trang của cổng thanh toán',
          ],
        },
        { description: 'Hai lượt đặt được coi là trùng ngày khi: ngày nhận cũ <= ngày trả mới và ngày trả cũ >= ngày nhận mới.' },
        { description: 'Mỗi giờ, một job xóa các lượt giữ chỗ đã quá 15 phút. Khi tìm phòng trống, mọi lượt giữ chỗ còn trong database đều được tính là đang giữ.' },
        { description: 'Trang web đếm ngược 15 phút và khóa nút thanh toán khi hết giờ. Khi tiền về, server tạo đơn đặt phòng mà không kiểm tra lại lượt giữ chỗ.' },
        { description: 'Cổng thanh toán gọi webhook khi khách trả tiền xong, và gọi lại nếu không nhận được trả lời. Mỗi lần được gọi, server tạo một đơn đặt phòng và gửi email xác nhận.' },
        { description: 'Trang web lấy 0 giờ của ngày khách chọn theo giờ trên máy khách, đổi sang UTC rồi lưu. Khách sạn xem ngày này theo giờ của khách sạn.' },
        { description: 'Khách được hủy miễn phí trước 18:00 ngày hôm trước ngày nhận phòng. Server so sánh với giờ hiện tại của chính nó.' },
        { description: 'Lúc 8:00 mỗi sáng, job trên cả 4 server tìm các đơn nhận phòng vào ngày mai và gửi email nhắc khách.' },
        { description: 'Mỗi đêm, hệ thống nhận file CSV các đơn từ những trang đặt phòng khác, và gửi lại file các đơn của mình.' },
        { description: 'Khi khách hủy, server xóa đơn khỏi database rồi gọi cổng thanh toán để hoàn tiền.' },
      ],
      en: [
        {
          description: 'When the guest clicks "Book", the API does these steps in order:',
          steps: [
            'Read the bookings and holds of that room',
            'If none of them overlap the dates, add a hold for 15 minutes',
            'Send the guest to the page of the payment gateway',
          ],
        },
        { description: 'Two stays count as overlapping when: old check-in date <= new check-out date and old check-out date >= new check-in date.' },
        { description: 'Every hour, a job deletes the holds that are older than 15 minutes. When searching for free rooms, every hold still in the database counts as active.' },
        { description: 'The website counts down 15 minutes and disables the payment button at the end. When the money arrives, the server creates the booking without checking the hold again.' },
        { description: 'The payment gateway calls a webhook when the guest has paid, and calls it again if it gets no reply. On every call, the server creates a booking and sends a confirmation email.' },
        { description: 'The website takes midnight of the chosen date in the time zone of the guest\'s device, converts it to UTC and saves it. The hotel sees this date in the hotel\'s own time zone.' },
        { description: 'A guest can cancel for free until 18:00 on the day before check-in. The server compares this with its own current time.' },
        { description: 'At 8:00 every morning, a job on each of the 4 servers finds the bookings that check in tomorrow and sends a reminder email.' },
        { description: 'Every night, the system receives a CSV file with the bookings from the other sites, and sends back a file with its own bookings.' },
        { description: 'When a guest cancels, the server deletes the booking from the database and then calls the payment gateway for a refund.' },
      ],
    },
    hints: {
      vi: [
        'Hai khách bấm "Đặt phòng" cho cùng một phòng, cách nhau 10 mili giây, thì sao?',
        'Một khách trả phòng ngày 10, khách khác muốn nhận phòng đó ngày 10. Hệ thống trả lời thế nào?',
        'Khách giữ chỗ lúc 9:01 rồi bỏ đi, job chạy lúc đúng mỗi giờ. Đến mấy giờ phòng mới bán lại được?',
        'Khách mở trang của cổng thanh toán ở phút 14 và trả tiền ở phút 20. Phòng lúc đó thuộc về ai?',
        'Server xử lý xong nhưng trả lời webhook chậm. Khách có mấy đơn đặt phòng và nhận mấy email?',
        'Khách ở Việt Nam đặt phòng ở Paris, nhận phòng ngày 10 tháng 3. Khách sạn thấy ngày nào?',
        'Khách hủy phòng ở Paris lúc 15:00 giờ Paris, ngày hôm trước ngày nhận phòng. Có bị mất tiền không?',
        'Sáng mai khách nhận được mấy email nhắc? Khách ở New York nhận lúc mấy giờ?',
        'Phòng vừa được bán trên trang khác lúc 9:00 sáng. Hệ thống của bạn biết khi nào?',
        'Hủy xong, gọi hoàn tiền bị lỗi. Khách gọi điện hỏi thì nhân viên tìm đơn ở đâu?',
        'Câu thêm điểm: nếu chỉ được sửa 2 thứ trước mùa du lịch, bạn chọn gì và vì sao?',
      ],
      en: [
        'Two guests click "Book" for the same room, 10 milliseconds apart. What happens?',
        'One guest checks out on the 10th, and another wants to check in to that room on the 10th. What does the system say?',
        'A guest holds a room at 9:01 and leaves, and the job runs on the hour. When can the room be sold again?',
        'A guest opens the page of the payment gateway in minute 14 and pays in minute 20. Whose room is it then?',
        'The server finishes the work but answers the webhook too slowly. How many bookings does the guest have, and how many emails?',
        'A guest in Vietnam books a room in Paris with check-in on March 10. Which date does the hotel see?',
        'A guest cancels a room in Paris at 15:00 Paris time, on the day before check-in. Do they lose their money?',
        'How many reminder emails does the guest get tomorrow morning? What time is it for a guest in New York?',
        'The room was just sold on another site at 9:00 in the morning. When does your system know?',
        'The booking is cancelled, but the refund call fails. When the guest phones, where do the staff find the booking?',
        'Bonus: if you could fix only 2 things before the holiday season, which would you choose and why?',
      ],
    },
  },
  {
    id: 'chat-design',
    group: SYSTEM_DESIGN,
    title: 'Chat app (System design)',
    prompt: {
      vi: 'Đây là thiết kế một ứng dụng chat, có ít nhất 10 vấn đề. Bạn đóng vai senior đang review thiết kế này. Với mỗi vấn đề, bạn nêu 3 ý ngắn: sai ở đâu, hậu quả thực tế với người dùng và cách sửa.',
      en: 'This is the design of a chat app, and it has at least 10 problems. You are the senior engineer reviewing the design. For each problem, give 3 short points: what is wrong, the real consequence for users and how to fix it.',
    },
    context: {
      vi: [
        '1 triệu người online cùng lúc, nhóm chat có tối đa 5.000 người',
        'Người dùng chủ yếu dùng điện thoại, hay mất mạng vài giây khi di chuyển',
        'Yêu cầu: không mất tin nhắn, không hiện trùng, mọi người trong cuộc trò chuyện thấy cùng một thứ tự',
      ],
      en: [
        '1 million people online at the same time, and up to 5,000 people in a group chat',
        'Most people use a phone and often lose the connection for a few seconds while moving',
        'Requirements: no lost messages, no duplicates, and everyone in a conversation sees the same order',
      ],
    },
    language: 'text',
    code: {
      vi: `     App điện thoại
            |
        WebSocket
            |
      Load Balancer
     (round-robin)
            |
    Chat server x 10
      |           |
      |           +--> Push notification
      |
  SQL Server (1 máy)`,
      en: `       Mobile app
            |
        WebSocket
            |
      Load Balancer
     (round-robin)
            |
    Chat server x 10
      |           |
      |           +--> Push notification
      |
  SQL Server (1 machine)`,
    },
    design: {
      vi: [
        { description: 'Mỗi chat server giữ trong RAM danh sách người dùng đang kết nối với nó. Khi có tin nhắn, server tìm người nhận trong danh sách này; không thấy thì coi là offline và gửi push notification.' },
        {
          description: 'Khi nhận một tin nhắn, chat server làm lần lượt:',
          steps: [
            'Báo "Đã gửi" cho người gửi',
            'Chuyển tin nhắn cho người nhận',
            'Lưu tin nhắn vào SQL Server',
          ],
        },
        { description: 'App không nhận được "Đã gửi" trong 5 giây thì tự gửi lại. Server lưu mỗi lần nhận được thành một tin nhắn mới.' },
        { description: 'Thời gian của tin nhắn lấy từ đồng hồ điện thoại người gửi. App sắp xếp tin nhắn theo thời gian này.' },
        { description: 'Với nhóm chat, server lưu cho mỗi thành viên một bản sao đầy đủ của tin nhắn, gửi lần lượt từng người, xong mới nhận tin nhắn tiếp theo của người gửi.' },
        { description: 'Khi có mạng lại, app mở WebSocket mới và hiện các tin nhắn đến từ lúc đó.' },
        { description: 'Mỗi lần deploy, cả 10 chat server restart cùng lúc. App mất kết nối thì thử lại mỗi giây một lần cho đến khi được.' },
        { description: 'Người dùng được coi là online cho đến khi server nhận được sự kiện đóng WebSocket. Mỗi lần trạng thái đổi, server ghi vào SQL Server và báo cho tất cả bạn bè.' },
        { description: 'Khi mở một cuộc trò chuyện, app gọi API kèm conversationId. API kiểm tra người dùng đã đăng nhập, rồi trả về toàn bộ tin nhắn của cuộc trò chuyện đó.' },
      ],
      en: [
        { description: 'Each chat server keeps in RAM a list of the users connected to it. When a message comes in, the server looks for the receiver in this list. If the receiver is not there, the server treats them as offline and sends a push notification.' },
        {
          description: 'When a chat server gets a message, it does these steps in order:',
          steps: [
            'Tell the sender "Sent"',
            'Pass the message to the receiver',
            'Save the message to SQL Server',
          ],
        },
        { description: 'If the app does not get "Sent" within 5 seconds, it sends the message again. The server saves each one it receives as a new message.' },
        { description: 'The time of a message comes from the clock on the sender\'s phone. The app sorts messages by this time.' },
        { description: 'For a group chat, the server saves a full copy of the message for each member and sends it to them one by one. Only then does it accept the sender\'s next message.' },
        { description: 'When the network is back, the app opens a new WebSocket and shows the messages that arrive from then on.' },
        { description: 'On every deploy, all 10 chat servers restart at the same time. An app that loses its connection tries again once every second until it succeeds.' },
        { description: 'A user counts as online until the server gets the WebSocket close event. Every time the status changes, the server writes it to SQL Server and tells all of the user\'s friends.' },
        { description: 'When a conversation is opened, the app calls the API with a conversationId. The API checks that the user is logged in, then returns all messages of that conversation.' },
      ],
    },
    hints: {
      vi: [
        'An kết nối với server 1, Bình kết nối với server 2. An nhắn cho Bình thì sao?',
        'Server chết ngay sau khi báo "Đã gửi" thì tin nhắn ở đâu?',
        'Tin nhắn đã lưu nhưng thông báo "Đã gửi" bị mất trên đường về thì Bình thấy gì?',
        'Điện thoại của An chạy chậm 5 phút thì cuộc trò chuyện hiện ra thế nào?',
        'Một người gửi 1 tin vào nhóm 5.000 người thì có bao nhiêu lần ghi vào database?',
        'Bình đi thang máy, mất mạng 30 giây. Tin nhắn trong 30 giây đó đi đâu?',
        'Ngay sau khi deploy, mỗi giây có bao nhiêu kết nối mới?',
        'Điện thoại tắt nguồn đột ngột thì server biết bằng cách nào?',
        'Tôi đổi conversationId trong request thành số khác thì sao?',
        'Câu thêm điểm: nếu chỉ được sửa 2 thứ trước ngày ra mắt, bạn chọn gì và vì sao?',
      ],
      en: [
        'An is connected to server 1 and Binh is connected to server 2. What happens when An sends Binh a message?',
        'If the server dies right after saying "Sent", where is the message?',
        'The message is saved, but the "Sent" reply is lost on the way back. What does Binh see?',
        'The clock on An\'s phone is 5 minutes slow. What does the conversation look like?',
        'One person sends 1 message to a group of 5,000 people. How many database writes is that?',
        'Binh is in an elevator and loses the network for 30 seconds. Where do the messages from those 30 seconds go?',
        'Right after a deploy, how many new connections are there per second?',
        'If a phone suddenly loses power, how does the server know?',
        'What if I change the conversationId in the request to another number?',
        'Bonus: if you could fix only 2 things before launch day, which would you choose and why?',
      ],
    },
  },
]
