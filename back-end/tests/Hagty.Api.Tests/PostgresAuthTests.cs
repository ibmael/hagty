using Hagty.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Hagty.Api.Tests;

public sealed class PostgresAuthTests
{
    [PostgresFact]
    public async Task Identity_schema_can_be_created()
    {
        var connectionString = Environment.GetEnvironmentVariable("HAGTY_TEST_POSTGRES");
        Assert.False(string.IsNullOrWhiteSpace(connectionString));
        var options = new DbContextOptionsBuilder<HagtyDbContext>().UseNpgsql(connectionString).Options;
        await using var db = new HagtyDbContext(options);
        Assert.True(await db.Database.CanConnectAsync());
        await db.Database.EnsureCreatedAsync();
    }
}

public sealed class PostgresFactAttribute : FactAttribute
{
    public PostgresFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("HAGTY_TEST_POSTGRES")))
        {
            Skip = "HAGTY_TEST_POSTGRES is not set. PostgreSQL integration test was not run.";
        }
    }
}
