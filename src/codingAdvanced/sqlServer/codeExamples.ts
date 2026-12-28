import type { Lang } from '../../i18n.ts'

// The SQL, the locks and the errors are copied from a real run: EF Core 10 on SQL Server 2019 LocalDB.
// BEGIN, COMMIT and ROLLBACK are written by hand, because SqlClient sends them as protocol messages, not as SQL text.

export interface TransactionStep {
  transactionA?: string
  transactionB?: string
  result: Record<Lang, string>
}

export const rowLockSteps: TransactionStep[] = [
  {
    transactionA: 'BEGIN TRANSACTION',
    result: { vi: 'Chưa có lock nào.', en: 'No locks yet.' },
  },
  {
    transactionA: 'UPDATE Products SET Stock = Stock - 1 WHERE Id = 1',
    result: { vi: 'A giữ X lock trên dòng 1.', en: 'A holds an X lock on row 1.' },
  },
  {
    transactionB: 'UPDATE Products SET Stock = Stock - 1 WHERE Id = 1',
    result: { vi: 'B xin X lock trên dòng 1 và phải chờ A.', en: 'B asks for an X lock on row 1 and has to wait for A.' },
  },
  {
    transactionA: 'COMMIT',
    result: { vi: 'A nhả lock. B nhận được lock và chạy tiếp.', en: 'A releases its lock. B gets the lock and continues.' },
  },
  {
    result: { vi: 'B trừ tiếp trên số mới. Stock giảm đúng 2.', en: 'B subtracts from the new number. Stock goes down by exactly 2.' },
  },
]

export const deadlockSteps: TransactionStep[] = [
  {
    transactionA: 'UPDATE Products ... WHERE Id = 1',
    result: { vi: 'A giữ dòng 1.', en: 'A holds row 1.' },
  },
  {
    transactionB: 'UPDATE Products ... WHERE Id = 2',
    result: { vi: 'B giữ dòng 2.', en: 'B holds row 2.' },
  },
  {
    transactionA: 'UPDATE Products ... WHERE Id = 2',
    result: { vi: 'A chờ B.', en: 'A waits for B.' },
  },
  {
    transactionB: 'UPDATE Products ... WHERE Id = 1',
    result: { vi: 'B chờ A. Không ai chạy tiếp được.', en: 'B waits for A. Neither can continue.' },
  },
  {
    result: {
      vi: 'SQL Server phát hiện vòng chờ, chọn B làm nạn nhân, rollback B và báo lỗi 1205. A chạy tiếp.',
      en: 'SQL Server finds the cycle, picks B as the victim, rolls B back and raises error 1205. A continues.',
    },
  },
]

export const rowLocksOutput = `Session  Resource  Mode  Status
63       OBJECT    IX    GRANT
63       PAGE      IX    GRANT
63       KEY       X     GRANT
65       OBJECT    IX    GRANT
65       PAGE      IX    GRANT
65       KEY       X     WAIT`

export const escalationOutput = `Rows updated  Locks held
1000          1000 KEY X, 5 PAGE IX, 1 OBJECT IX
6000          6000 KEY X, 26 PAGE IX, 1 OBJECT IX
7000          OBJECT X`

export const singleSaveCode = `var product = await database.Products.SingleAsync(product => product.Id == 1);
product.Stock -= 1;
await database.SaveChangesAsync();`

export const singleSaveSql = `SELECT TOP(2) [p].[Id], [p].[Name], [p].[Stock]
FROM [Products] AS [p]
WHERE [p].[Id] = 1

SET IMPLICIT_TRANSACTIONS OFF;
SET NOCOUNT ON;
UPDATE [Products] SET [Stock] = @p0
OUTPUT 1
WHERE [Id] = @p1;`

export const multipleSaveCode = `var product = await database.Products.SingleAsync(product => product.Id == 1);
product.Stock -= 1;
database.Orders.Add(new Order { ProductId = 1 });
await database.SaveChangesAsync();`

export const multipleSaveSql = `-- SELECT ...

BEGIN TRANSACTION

SET NOCOUNT ON;
INSERT INTO [Orders] ([ProductId])
OUTPUT INSERTED.[Id]
VALUES (@p0);
UPDATE [Products] SET [Stock] = @p1
OUTPUT 1
WHERE [Id] = @p2;

COMMIT`

export const explicitTransactionCode = `await using var transaction = await database.Database.BeginTransactionAsync();

var product = await database.Products.SingleAsync(product => product.Id == 1);
product.Stock -= 1;
await database.SaveChangesAsync();

database.Orders.Add(new Order { ProductId = 1 });
await database.SaveChangesAsync();

await transaction.CommitAsync();`

export const explicitTransactionSql = `BEGIN TRANSACTION

SELECT TOP(2) [p].[Id], [p].[Name], [p].[Stock]
FROM [Products] AS [p]
WHERE [p].[Id] = 1

SAVE TRANSACTION [__EFSavePoint];
SET IMPLICIT_TRANSACTIONS OFF;
SET NOCOUNT ON;
UPDATE [Products] SET [Stock] = @p0
OUTPUT 1
WHERE [Id] = @p1;
-- X lock on the product row starts here

SAVE TRANSACTION [__EFSavePoint];
SET IMPLICIT_TRANSACTIONS OFF;
SET NOCOUNT ON;
INSERT INTO [Orders] ([ProductId])
OUTPUT INSERTED.[Id]
VALUES (@p0);
-- X lock on the new order row starts here

COMMIT
-- all locks are released here`

export const atomicUpdateCode = `var updatedRowCount = await database.Products
    .Where(product => product.Id == 1 && product.Stock > 0)
    .ExecuteUpdateAsync(setters => setters
        .SetProperty(product => product.Stock, product => product.Stock - 1));

if (updatedRowCount == 0)
{
    // Out of stock
}`

export const atomicUpdateSql = `UPDATE [p]
SET [p].[Stock] = [p].[Stock] - 1
FROM [Products] AS [p]
WHERE [p].[Id] = 1 AND [p].[Stock] > 0`

export const updateLockCode = `await using var transaction = await database.Database.BeginTransactionAsync();

var product = await database.Products
    .FromSql($"SELECT * FROM Products WITH (UPDLOCK) WHERE Id = {productId}")
    .SingleAsync();

// C# logic that SQL cannot run.
product.Stock = stockCalculator.CalculateNewStock(product);
await database.SaveChangesAsync();

await transaction.CommitAsync();`

export const updateLockSql = `BEGIN TRANSACTION

SELECT TOP(2) [p].[Id], [p].[Name], [p].[Stock]
FROM (
    SELECT * FROM Products WITH (UPDLOCK) WHERE Id = @p0
) AS [p]
-- U lock on the product row starts here

SAVE TRANSACTION [__EFSavePoint];
SET IMPLICIT_TRANSACTIONS OFF;
SET NOCOUNT ON;
UPDATE [Products] SET [Stock] = @p0
OUTPUT 1
WHERE [Id] = @p1;
-- the U lock becomes an X lock here

COMMIT
-- all locks are released here`

export const retryCode = `var executionStrategy = database.Database.CreateExecutionStrategy();

await executionStrategy.ExecuteAsync(async () =>
{
    // Forget the changes of the failed attempt.
    database.ChangeTracker.Clear();

    await using var transaction = await database.Database.BeginTransactionAsync();
    // Read, change and save here.
    await transaction.CommitAsync();
});`

export const rowVersionCode = `public class Voucher
{
    public int Id { get; set; }
    public int Remaining { get; set; }

    [Timestamp]
    public byte[] RowVersion { get; set; } = [];
}

var voucher = await database.Vouchers.SingleAsync(voucher => voucher.Id == 1);
voucher.Remaining -= 1;

try
{
    await database.SaveChangesAsync();
}
catch (DbUpdateConcurrencyException)
{
    // Someone else changed the row: reload it and try again, or tell the user.
}`

export const rowVersionSql = `SET IMPLICIT_TRANSACTIONS OFF;
SET NOCOUNT ON;
UPDATE [Vouchers] SET [Remaining] = @p0
OUTPUT INSERTED.[RowVersion]
WHERE [Id] = @p1 AND [RowVersion] = @p2;`
