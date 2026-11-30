using Hagty.Domain.Auth;

namespace Hagty.Application.Auth;

public interface IUserDirectory
{
    Task<UserAccount?> FindByEmailAsync(string email, CancellationToken cancellationToken);

    Task<UserAccount?> FindByIdAsync(Guid userId, CancellationToken cancellationToken);

    Task<AccountCreateResult> CreateAsync(string email, string password, CancellationToken cancellationToken);

    Task<bool> CheckPasswordAsync(Guid userId, string password, CancellationToken cancellationToken);
}

public enum AccountCreateStatus
{
    Created,
    Duplicate,
    Invalid,
}

public sealed record AccountCreateResult(AccountCreateStatus Status, UserAccount? User, IReadOnlyList<string> Errors);

public interface IRefreshSessionStore
{
    Task<T> InTransactionAsync<T>(Func<CancellationToken, Task<T>> action, CancellationToken cancellationToken);

    Task AddAsync(RefreshSession session, CancellationToken cancellationToken);

    Task<RefreshSession?> FindByHashAsync(string tokenHash, CancellationToken cancellationToken);

    Task RevokeFamilyAsync(Guid familyId, DateTimeOffset revokedAt, CancellationToken cancellationToken);

    Task SaveAsync(CancellationToken cancellationToken);
}

public interface IAccessTokenIssuer
{
    string Issue(UserAccount user, DateTimeOffset now);

    int AccessTokenSeconds { get; }

    TimeSpan RefreshLifetime { get; }
}

public interface IRefreshTokenFactory
{
    string CreateRawToken();

    string Hash(string rawToken);
}

public sealed record AuthResult(string AccessToken, string RefreshToken, int ExpiresIn, UserAccount User);

public abstract record RegisterOutcome
{
    public sealed record Created(AuthResult Result) : RegisterOutcome;

    public sealed record Conflict(string Detail) : RegisterOutcome;

    public sealed record Invalid(IReadOnlyList<string> Errors) : RegisterOutcome;
}

public abstract record LoginOutcome
{
    public sealed record Success(AuthResult Result) : LoginOutcome;

    public sealed record InvalidCredentials : LoginOutcome;
}

public abstract record RefreshOutcome
{
    public sealed record Success(AuthResult Result) : RefreshOutcome;

    public sealed record Invalid : RefreshOutcome;
}
