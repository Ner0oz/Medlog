using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Medlog.Domain.Abstractions.Services;          // IUnitOfWork
using Medlog.Infrastructure.Persistence;            // MedlogDbContext

namespace Medlog.Infrastructure.Persistence
{
    public sealed class EfUnitOfWork : IUnitOfWork
    {
        private readonly MedlogDbContext _db;

        public EfUnitOfWork(MedlogDbContext db) => _db = db;

        public async Task ExecuteInTransactionAsync(Func<CancellationToken, Task> action, CancellationToken ct = default)
        {
            // If a transaction already exists, reuse it; otherwise start one.
            if (_db.Database.CurrentTransaction is not null)
            {
                await action(ct);
                return;
            }

            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            await action(ct);
            await tx.CommitAsync(ct);
        }

        // OPTIONAL helper we discussed; add only if you extended the interface
        public Task<int> ExecuteSqlAsync(string sql, CancellationToken ct = default, params object[] args)
            => _db.Database.ExecuteSqlRawAsync(sql, args, ct);
    }
}
