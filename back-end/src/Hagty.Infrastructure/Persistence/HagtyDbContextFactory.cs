using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Hagty.Infrastructure.Persistence;

public sealed class HagtyDbContextFactory : IDesignTimeDbContextFactory<HagtyDbContext>
{
    public HagtyDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Default")
            ?? "Host=localhost;Port=5432;Database=hagty;Username=hagty;Password=design-time-only";
        var options = new DbContextOptionsBuilder<HagtyDbContext>();
        options.UseNpgsql(connectionString);
        return new HagtyDbContext(options.Options);
    }
}
