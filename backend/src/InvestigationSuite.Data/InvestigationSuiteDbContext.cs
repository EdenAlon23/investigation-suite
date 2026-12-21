using InvestigationSuite.Core.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace InvestigationSuite.Data;

public sealed class InvestigationSuiteDbContext(DbContextOptions<InvestigationSuiteDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<InvestigationCase> Cases => Set<InvestigationCase>();
    public DbSet<CaseMember> CaseMembers => Set<CaseMember>();
    public DbSet<EvidenceItem> EvidenceItems => Set<EvidenceItem>();
    public DbSet<CustodyEvent> CustodyEvents => Set<CustodyEvent>();
    public DbSet<InvestigationEntity> Entities => Set<InvestigationEntity>();
    public DbSet<EntitySource> EntitySources => Set<EntitySource>();
    public DbSet<Relationship> Relationships => Set<Relationship>();
    public DbSet<AuditEntry> AuditEntries => Set<AuditEntry>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // One IEntityTypeConfiguration per entity (SRP), discovered by reflection.
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(InvestigationSuiteDbContext).Assembly);
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // Every enum is stored as text (readable in raw SQL, safe against enum reordering).
        configurationBuilder.Properties<Enum>().HaveConversion<string>().HaveMaxLength(40);
    }
}
