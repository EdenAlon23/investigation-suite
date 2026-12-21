using InvestigationSuite.Core.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace InvestigationSuite.Data.Configurations;

internal sealed class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> b)
    {
        b.ToTable("users");
        b.HasKey(x => x.Id);
        b.Property(x => x.Email).HasMaxLength(254).IsRequired();
        b.HasIndex(x => x.Email).IsUnique(); // login lookup + no duplicate accounts
        b.Property(x => x.DisplayName).HasMaxLength(120).IsRequired();
        b.Property(x => x.PasswordHash).HasMaxLength(512).IsRequired();
        b.HasMany(x => x.Roles).WithOne(x => x.User).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        b.Navigation(x => x.Roles).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

internal sealed class RoleConfiguration : IEntityTypeConfiguration<Role>
{
    // Fixed ids so the seed is stable across migrations and environments.
    internal static readonly Guid AdminId = Guid.Parse("01940000-0000-7000-8000-000000000001");
    internal static readonly Guid InvestigatorId = Guid.Parse("01940000-0000-7000-8000-000000000002");
    internal static readonly Guid AnalystId = Guid.Parse("01940000-0000-7000-8000-000000000003");
    internal static readonly Guid AuditorId = Guid.Parse("01940000-0000-7000-8000-000000000004");

    public void Configure(EntityTypeBuilder<Role> b)
    {
        b.ToTable("roles");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).HasMaxLength(50).IsRequired();
        b.HasIndex(x => x.Name).IsUnique();
        b.HasData(
            new Role(AdminId, Role.Admin),
            new Role(InvestigatorId, Role.Investigator),
            new Role(AnalystId, Role.Analyst),
            new Role(AuditorId, Role.Auditor));
    }
}

internal sealed class UserRoleConfiguration : IEntityTypeConfiguration<UserRole>
{
    public void Configure(EntityTypeBuilder<UserRole> b)
    {
        b.ToTable("user_roles");
        b.HasKey(x => new { x.UserId, x.RoleId }); // composite PK = no duplicate grants, and covers "roles of user X"
        b.HasIndex(x => x.RoleId);                 // reverse lookup: "who are the admins?"
        b.HasOne(x => x.Role).WithMany().HasForeignKey(x => x.RoleId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<User>().WithMany().HasForeignKey(x => x.GrantedByUserId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class RefreshTokenConfiguration : IEntityTypeConfiguration<RefreshToken>
{
    public void Configure(EntityTypeBuilder<RefreshToken> b)
    {
        b.ToTable("refresh_tokens");
        b.HasKey(x => x.Id);
        b.Property(x => x.TokenHash).HasMaxLength(64).IsFixedLength().IsRequired();
        b.HasIndex(x => x.TokenHash).IsUnique(); // every refresh call looks up by hash
        b.HasIndex(x => x.FamilyId);             // revoke-whole-family on reuse detection
        b.HasIndex(x => new { x.UserId, x.ExpiresAt }); // "revoke all sessions of user" + cleanup job
        b.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}
