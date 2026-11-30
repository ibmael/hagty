using Hagty.Application.Auth;
using Hagty.Domain.Auth;
using Hagty.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Hagty.Infrastructure.Auth;

public sealed class RefreshSessionStore(HagtyDbContext db) : IRefreshSessionStore
{
    public async Task<T> InTransactionAsync<T>(Func<CancellationToken, Task<T>> action, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var result = await action(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return result;
    }

    public Task AddAsync(RefreshSession session, CancellationToken cancellationToken)
    {
        return db.RefreshSessions.AddAsync(session, cancellationToken).AsTask();
    }

    public Task<RefreshSession?> FindByHashAsync(string tokenHash, CancellationToken cancellationToken)
    {
        return db.RefreshSessions.SingleOrDefaultAsync(session => session.TokenHash == tokenHash, cancellationToken);
    }

    public async Task RevokeFamilyAsync(Guid familyId, DateTimeOffset revokedAt, CancellationToken cancellationToken)
    {
        var sessions = await db.RefreshSessions
            .Where(session => session.FamilyId == familyId && session.RevokedAt == null)
            .ToListAsync(cancellationToken);
        foreach (var session in sessions)
        {
            session.RevokedAt = revokedAt;
        }
    }

    public Task SaveAsync(CancellationToken cancellationToken)
    {
        return db.SaveChangesAsync(cancellationToken);
    }
}
