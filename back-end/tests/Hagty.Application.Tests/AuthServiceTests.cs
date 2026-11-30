using Hagty.Application.Auth;
using Hagty.Domain.Auth;

namespace Hagty.Application.Tests;

public sealed class AuthServiceTests
{
    [Fact]
    public async Task Refresh_rotates_the_token_and_reuse_revokes_the_family()
    {
        var users = new FakeUsers();
        var sessions = new FakeSessions();
        var refresh = new RefreshTokenFactory();
        var service = new AuthService(users, sessions, new FakeIssuer(), refresh, new FixedClock());

        var registered = await service.RegisterAsync("owner@hagty.test", "Str0ng-pass", CancellationToken.None);
        var created = Assert.IsType<RegisterOutcome.Created>(registered);
        var first = created.Result.RefreshToken;

        var rotated = await service.RefreshAsync(first, CancellationToken.None);
        var second = Assert.IsType<RefreshOutcome.Success>(rotated).Result.RefreshToken;
        Assert.NotEqual(first, second);

        var reuse = await service.RefreshAsync(first, CancellationToken.None);
        Assert.IsType<RefreshOutcome.Invalid>(reuse);

        var familyRevoked = await service.RefreshAsync(second, CancellationToken.None);
        Assert.IsType<RefreshOutcome.Invalid>(familyRevoked);
        Assert.DoesNotContain(sessions.Sessions, session => session.TokenHash.Contains(first, StringComparison.Ordinal));
        Assert.All(sessions.Sessions, session => Assert.NotNull(session.RevokedAt));
    }

    [Fact]
    public async Task Logout_is_idempotent_and_blocks_refresh()
    {
        var service = new AuthService(new FakeUsers(), new FakeSessions(), new FakeIssuer(), new RefreshTokenFactory(), new FixedClock());
        var registered = Assert.IsType<RegisterOutcome.Created>(
            await service.RegisterAsync("owner@hagty.test", "Str0ng-pass", CancellationToken.None));

        await service.LogoutAsync(registered.Result.RefreshToken, CancellationToken.None);
        await service.LogoutAsync(registered.Result.RefreshToken, CancellationToken.None);

        Assert.IsType<RefreshOutcome.Invalid>(await service.RefreshAsync(registered.Result.RefreshToken, CancellationToken.None));
    }

    [Fact]
    public void Refresh_token_hash_is_not_the_raw_token()
    {
        var factory = new RefreshTokenFactory();
        var raw = factory.CreateRawToken();
        var hash = factory.Hash(raw);

        Assert.Equal(64, hash.Length);
        Assert.DoesNotContain(raw, hash);
    }

    private sealed class FixedClock : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => new(2026, 11, 30, 17, 0, 0, TimeSpan.Zero);
    }

    private sealed class FakeIssuer : IAccessTokenIssuer
    {
        public int AccessTokenSeconds => 900;

        public TimeSpan RefreshLifetime => TimeSpan.FromDays(30);

        public string Issue(UserAccount user, DateTimeOffset now) => $"access-{user.Id:N}";
    }

    private sealed class FakeUsers : IUserDirectory
    {
        private readonly Dictionary<string, UserAccount> _users = new(StringComparer.OrdinalIgnoreCase);

        public Task<UserAccount?> FindByEmailAsync(string email, CancellationToken cancellationToken)
        {
            _users.TryGetValue(email, out var user);
            return Task.FromResult(user);
        }

        public Task<UserAccount?> FindByIdAsync(Guid userId, CancellationToken cancellationToken)
        {
            return Task.FromResult(_users.Values.SingleOrDefault(user => user.Id == userId));
        }

        public Task<AccountCreateResult> CreateAsync(string email, string password, CancellationToken cancellationToken)
        {
            if (_users.ContainsKey(email))
            {
                return Task.FromResult(new AccountCreateResult(AccountCreateStatus.Duplicate, null, ["duplicate"]));
            }

            var user = new UserAccount(Guid.NewGuid(), email);
            _users[email] = user;
            return Task.FromResult(new AccountCreateResult(AccountCreateStatus.Created, user, []));
        }

        public Task<bool> CheckPasswordAsync(Guid userId, string password, CancellationToken cancellationToken)
        {
            return Task.FromResult(true);
        }
    }

    private sealed class FakeSessions : IRefreshSessionStore
    {
        public List<RefreshSession> Sessions { get; } = [];

        public Task<T> InTransactionAsync<T>(Func<CancellationToken, Task<T>> action, CancellationToken cancellationToken)
        {
            return action(cancellationToken);
        }

        public Task AddAsync(RefreshSession session, CancellationToken cancellationToken)
        {
            Sessions.Add(session);
            return Task.CompletedTask;
        }

        public Task<RefreshSession?> FindByHashAsync(string tokenHash, CancellationToken cancellationToken)
        {
            return Task.FromResult(Sessions.SingleOrDefault(session => session.TokenHash == tokenHash));
        }

        public Task RevokeFamilyAsync(Guid familyId, DateTimeOffset revokedAt, CancellationToken cancellationToken)
        {
            foreach (var session in Sessions.Where(session => session.FamilyId == familyId && session.RevokedAt is null))
            {
                session.RevokedAt = revokedAt;
            }

            return Task.CompletedTask;
        }

        public Task SaveAsync(CancellationToken cancellationToken)
        {
            return Task.CompletedTask;
        }
    }
}
