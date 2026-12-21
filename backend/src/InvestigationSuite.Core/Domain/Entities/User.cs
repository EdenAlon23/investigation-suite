using InvestigationSuite.Core.Domain.Common;

namespace InvestigationSuite.Core.Domain.Entities;

/// <summary>
/// A system user. Never hard-deleted: deactivate instead, because audit entries and custody events
/// must keep pointing at the real actor for the lifetime of every case they touched.
/// </summary>
public sealed class User : Entity
{
    private readonly List<UserRole> _roles = [];

    private User() { } // EF Core

    public User(string email, string displayName, string passwordHash, DateTimeOffset createdAt)
    {
        Email = Guard.NotBlank(email, nameof(email), 254).ToLowerInvariant();
        DisplayName = Guard.NotBlank(displayName, nameof(displayName), 120);
        PasswordHash = Guard.NotBlank(passwordHash, nameof(passwordHash), 512);
        CreatedAt = Guard.Utc(createdAt, nameof(createdAt));
        SecurityStamp = Guid.NewGuid();
        IsActive = true;
    }

    /// <summary>Stored normalized (lowercase) so the unique index is effectively case-insensitive.</summary>
    public string Email { get; private set; } = null!;
    public string DisplayName { get; private set; } = null!;

    /// <summary>Encoded Argon2id hash (PHC string: algorithm, params, salt, hash). Never the password.</summary>
    public string PasswordHash { get; private set; } = null!;

    /// <summary>Rotated on password change / role change; embedded in JWTs so old tokens can be rejected.</summary>
    public Guid SecurityStamp { get; private set; }

    public bool IsActive { get; private set; }
    public int FailedLoginCount { get; private set; }
    public DateTimeOffset? LockoutEndsAt { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }

    public IReadOnlyCollection<UserRole> Roles => _roles.AsReadOnly();

    public void Deactivate()
    {
        IsActive = false;
        SecurityStamp = Guid.NewGuid();
    }
}
