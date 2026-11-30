using Hagty.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Hagty.Api.Tests;

public sealed class HagtyApiFactory : WebApplicationFactory<Program>
{
    private readonly SqliteConnection _connection = new("Data Source=:memory:");
    private bool _disposed;

    public HagtyApiFactory()
    {
        _connection.Open();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Test");
        builder.UseSetting("ConnectionStrings:Default", "Host=127.0.0.1;Port=5432;Database=hagty;Username=hagty;Password=test-only");
        builder.UseSetting("Jwt:Issuer", "hagty-test");
        builder.UseSetting("Jwt:Audience", "hagty-mobile-test");
        builder.UseSetting("Jwt:SigningKey", new string('k', 48));
        builder.UseSetting("Jwt:AccessTokenMinutes", "15");
        builder.UseSetting("Jwt:RefreshTokenDays", "30");
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<HagtyDbContext>>();
            services.RemoveAll<HagtyDbContext>();
            services.RemoveAll<IDbContextOptionsConfiguration<HagtyDbContext>>();
            services.AddDbContext<HagtyDbContext>(options => options.UseSqlite(_connection));
        });
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing && !_disposed)
        {
            _disposed = true;
            _connection.Dispose();
        }

        base.Dispose(disposing);
    }
}
