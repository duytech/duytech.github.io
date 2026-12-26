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
]
