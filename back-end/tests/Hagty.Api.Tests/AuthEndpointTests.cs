using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using Hagty.Api.Auth;
using Hagty.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Hagty.Api.Tests;

public sealed class AuthEndpointTests : IClassFixture<AuthApiFixture>
{
    private readonly AuthApiFixture _fixture;

    public AuthEndpointTests(AuthApiFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task Register_login_refresh_logout_and_me_keep_tokens_hashed()
    {
        var email = $"owner-{Guid.NewGuid():N}@hagty.test";
        var registered = await PostAsync<AuthResponse>("/api/auth/register", new { email, password = "Str0ng-pass" }, HttpStatusCode.Created);
        Assert.False(string.IsNullOrWhiteSpace(registered.AccessToken));

        using var me = new HttpRequestMessage(HttpMethod.Get, "/api/auth/me?userId=00000000-0000-0000-0000-000000000099");
        me.Headers.Authorization = new AuthenticationHeaderValue("Bearer", registered.AccessToken);
        var meResponse = await _fixture.Client.SendAsync(me);
        var profile = await meResponse.Content.ReadFromJsonAsync<UserResponse>();
        Assert.Equal(HttpStatusCode.OK, meResponse.StatusCode);
        Assert.Equal(email, profile?.Email);
        Assert.NotEqual(Guid.Empty, profile?.Id);

        var loggedIn = await PostAsync<AuthResponse>("/api/auth/login", new { email, password = "Str0ng-pass" }, HttpStatusCode.OK);
        var rotated = await PostAsync<AuthResponse>("/api/auth/refresh", new { refreshToken = loggedIn.RefreshToken }, HttpStatusCode.OK);
        Assert.NotEqual(loggedIn.RefreshToken, rotated.RefreshToken);

        var reuse = await _fixture.Client.PostAsJsonAsync("/api/auth/refresh", new { refreshToken = loggedIn.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, reuse.StatusCode);
        var revokedFamily = await _fixture.Client.PostAsJsonAsync("/api/auth/refresh", new { refreshToken = rotated.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, revokedFamily.StatusCode);

        var logout = await _fixture.Client.PostAsJsonAsync("/api/auth/logout", new { refreshToken = registered.RefreshToken });
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
        var logoutAgain = await _fixture.Client.PostAsJsonAsync("/api/auth/logout", new { refreshToken = registered.RefreshToken });
        Assert.Equal(HttpStatusCode.NoContent, logoutAgain.StatusCode);

        using var scope = _fixture.Factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<HagtyDbContext>();
        var hashes = await db.RefreshSessions.Select(session => session.TokenHash).ToListAsync();
        Assert.NotEmpty(hashes);
        Assert.DoesNotContain(hashes, hash => hash.Contains(registered.RefreshToken, StringComparison.Ordinal));
        Assert.Contains(Hash(registered.RefreshToken), hashes);
        Assert.Contains(Hash(loggedIn.RefreshToken), hashes);
        Assert.Contains(Hash(rotated.RefreshToken), hashes);
    }

    [Fact]
    public async Task Duplicate_registration_and_bad_login_are_rejected()
    {
        var email = $"dup-{Guid.NewGuid():N}@hagty.test";
        await PostAsync<AuthResponse>("/api/auth/register", new { email, password = "Str0ng-pass" }, HttpStatusCode.Created);

        var duplicate = await _fixture.Client.PostAsJsonAsync("/api/auth/register", new { email, password = "Str0ng-pass" });
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);

        var badPassword = await _fixture.Client.PostAsJsonAsync("/api/auth/login", new { email, password = "Wrong-pass1" });
        Assert.Equal(HttpStatusCode.Unauthorized, badPassword.StatusCode);

        var unknown = await _fixture.Client.PostAsJsonAsync("/api/auth/login", new { email = "missing@hagty.test", password = "Str0ng-pass" });
        Assert.Equal(HttpStatusCode.Unauthorized, unknown.StatusCode);
    }

    [Fact]
    public async Task Me_requires_a_token_and_health_is_live()
    {
        var me = await _fixture.Client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, me.StatusCode);

        var health = await _fixture.Client.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, health.StatusCode);
    }

    private async Task<T> PostAsync<T>(string path, object body, HttpStatusCode expected)
    {
        var response = await _fixture.Client.PostAsJsonAsync(path, body);
        Assert.Equal(expected, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<T>();
        return payload ?? throw new InvalidOperationException($"Empty response from {path}.");
    }

    private static string Hash(string rawToken)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken));
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}

public sealed class AuthApiFixture : IDisposable
{
    public HagtyApiFactory Factory { get; } = new();

    public HttpClient Client { get; }

    public AuthApiFixture()
    {
        Client = Factory.CreateClient();
        using var scope = Factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<HagtyDbContext>();
        db.Database.EnsureCreated();
    }

    public void Dispose()
    {
        Client.Dispose();
        Factory.Dispose();
    }
}
