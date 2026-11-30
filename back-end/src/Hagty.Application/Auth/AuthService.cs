using Hagty.Domain.Auth;

namespace Hagty.Application.Auth;

public sealed class AuthService(
    IUserDirectory users,
    IRefreshSessionStore sessions,
    IAccessTokenIssuer accessTokens,
    IRefreshTokenFactory refreshTokens,
    TimeProvider clock)
{
    public async Task<RegisterOutcome> RegisterAsync(string email, string password, CancellationToken cancellationToken)
    {
        var created = await users.CreateAsync(email.Trim(), password, cancellationToken);
        if (created.Status == AccountCreateStatus.Duplicate)
        {
            return new RegisterOutcome.Conflict("An account with that email already exists.");
        }

        if (created.Status == AccountCreateStatus.Invalid || created.User is null)
        {
            return new RegisterOutcome.Invalid(created.Errors);
        }

        var result = await IssueAsync(created.User, Guid.NewGuid(), cancellationToken);
        return new RegisterOutcome.Created(result);
    }

    public async Task<LoginOutcome> LoginAsync(string email, string password, CancellationToken cancellationToken)
    {
        var user = await users.FindByEmailAsync(email.Trim(), cancellationToken);
        if (user is null || !await users.CheckPasswordAsync(user.Id, password, cancellationToken))
        {
            return new LoginOutcome.InvalidCredentials();
        }

        var result = await IssueAsync(user, Guid.NewGuid(), cancellationToken);
        return new LoginOutcome.Success(result);
    }

    public Task<RefreshOutcome> RefreshAsync(string refreshToken, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var hash = refreshTokens.Hash(refreshToken);
        return sessions.InTransactionAsync<RefreshOutcome>(async innerCancellation =>
        {
            var current = await sessions.FindByHashAsync(hash, innerCancellation);
            if (current is null || current.ExpiresAt <= now)
            {
                return new RefreshOutcome.Invalid();
            }

            if (current.RevokedAt is not null || current.ReplacedBySessionId is not null)
            {
                await sessions.RevokeFamilyAsync(current.FamilyId, now, innerCancellation);
                await sessions.SaveAsync(innerCancellation);
                return new RefreshOutcome.Invalid();
            }

            var user = await users.FindByIdAsync(current.UserId, innerCancellation);
            if (user is null)
            {
                return new RefreshOutcome.Invalid();
            }

            var raw = refreshTokens.CreateRawToken();
            var next = new RefreshSession
            {
                Id = Guid.NewGuid(),
                UserId = current.UserId,
                FamilyId = current.FamilyId,
                TokenHash = refreshTokens.Hash(raw),
                CreatedAt = now,
                ExpiresAt = now.Add(accessTokens.RefreshLifetime),
            };
            current.RevokedAt = now;
            current.ReplacedBySessionId = next.Id;
            await sessions.AddAsync(next, innerCancellation);
            await sessions.SaveAsync(innerCancellation);
            return new RefreshOutcome.Success(new AuthResult(accessTokens.Issue(user, now), raw, accessTokens.AccessTokenSeconds, user));
        }, cancellationToken);
    }

    public async Task LogoutAsync(string refreshToken, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var hash = refreshTokens.Hash(refreshToken);
        await sessions.InTransactionAsync(async innerCancellation =>
        {
            var current = await sessions.FindByHashAsync(hash, innerCancellation);
            if (current is not null && current.RevokedAt is null)
            {
                current.RevokedAt = now;
                await sessions.SaveAsync(innerCancellation);
            }

            return true;
        }, cancellationToken);
    }

    public Task<UserAccount?> GetAccountAsync(Guid userId, CancellationToken cancellationToken)
    {
        return users.FindByIdAsync(userId, cancellationToken);
    }

    private Task<AuthResult> IssueAsync(UserAccount user, Guid familyId, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var raw = refreshTokens.CreateRawToken();
        var session = new RefreshSession
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            FamilyId = familyId,
            TokenHash = refreshTokens.Hash(raw),
            CreatedAt = now,
            ExpiresAt = now.Add(accessTokens.RefreshLifetime),
        };

        return sessions.InTransactionAsync(async innerCancellation =>
        {
            await sessions.AddAsync(session, innerCancellation);
            await sessions.SaveAsync(innerCancellation);
            return new AuthResult(accessTokens.Issue(user, now), raw, accessTokens.AccessTokenSeconds, user);
        }, cancellationToken);
    }
}
