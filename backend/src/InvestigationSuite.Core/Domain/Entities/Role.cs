using InvestigationSuite.Core.Domain.Common;

namespace InvestigationSuite.Core.Domain.Entities;

/// <summary>Global (system-wide) role. Seeded, not user-editable. Per-case rights live in <see cref="CaseMember"/>.</summary>
public sealed class Role : Entity
{
    public const string Admin = "Admin";               // manages users/roles; does NOT see case content by default
    public const string Investigator = "Investigator"; // creates cases, registers evidence
    public const string Analyst = "Analyst";           // runs analytics modules on cases they are a member of
    public const string Auditor = "Auditor";           // read-only access to the audit log

    private Role() { }

    public Role(Guid id, string name)
    {
        Id = id;
        Name = Guard.NotBlank(name, nameof(name), 50);
    }

    public string Name { get; private set; } = null!;
}

/// <summary>Join entity for the User ↔ Role many-to-many. Explicit (not EF skip-navigation) so we can audit who granted it.</summary>
public sealed class UserRole
{
    private UserRole() { }

    public UserRole(Guid userId, Guid roleId, Guid grantedByUserId, DateTimeOffset grantedAt)
    {
        UserId = userId;
        RoleId = roleId;
        GrantedByUserId = grantedByUserId;
        GrantedAt = Guard.Utc(grantedAt, nameof(grantedAt));
    }

    public Guid UserId { get; private set; }
    public Guid RoleId { get; private set; }
    public Guid GrantedByUserId { get; private set; }
    public DateTimeOffset GrantedAt { get; private set; }

    public User User { get; private set; } = null!;
    public Role Role { get; private set; } = null!;
}
