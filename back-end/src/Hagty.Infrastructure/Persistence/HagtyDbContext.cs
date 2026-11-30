using Hagty.Domain.Auth;
using Hagty.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Hagty.Infrastructure.Persistence;

public sealed class HagtyDbContext(DbContextOptions<HagtyDbContext> options)
    : IdentityDbContext<HagtyUser, IdentityRole<Guid>, Guid>(options)
{
    public DbSet<RefreshSession> RefreshSessions => Set<RefreshSession>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<RefreshSession>(session =>
        {
            session.ToTable("refresh_sessions");
            session.HasKey(entry => entry.Id);
            session.Property(entry => entry.TokenHash).HasMaxLength(64).IsRequired();
            session.HasIndex(entry => entry.TokenHash).IsUnique();
            session.HasIndex(entry => entry.UserId);
            session.HasIndex(entry => entry.FamilyId);
        });
    }
}
