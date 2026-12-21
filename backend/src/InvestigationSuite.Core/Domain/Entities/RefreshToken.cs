using InvestigationSuite.Core.Domain.Common;

namespace InvestigationSuite.Core.Domain.Entities;

/// <summary>
/// Opaque refresh token, stored as a SHA-256 hash (a DB leak can't be replayed).
/// Rotation: each use issues a new token in the same <see cref="FamilyId"/> and revokes the old one.
/// Reuse of a revoked token ⇒ the whole family is revoked (token theft detection).
/// </summary>
public sealed class RefreshToken : Entity
{
    private RefreshToken() { }

    public RefreshToken(Guid userId, string tokenHash, Guid familyId, DateTimeOffset createdAt, DateTimeOffset expiresAt)
    {
        UserId = userId;
        TokenHash = Guard.Sha256Hex(tokenHash, nameof(tokenHash));
        FamilyId = familyId;
        CreatedAt = Guard.Utc(createdAt, nameof(createdAt));
        ExpiresAt = Guard.Utc(expiresAt, nameof(expiresAt));
        if (expiresAt <= createdAt)
        {
            throw new DomainException("Refresh token must expire after it is created.");
        }
    }

    public Guid UserId { get; private set; }
    public string TokenHash { get; private set; } = null!;
    public Guid FamilyId { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset ExpiresAt { get; private set; }
    public DateTimeOffset? RevokedAt { get; private set; }
    public Guid? ReplacedByTokenId { get; private set; }

    public User User { get; private set; } = null!;

    public bool IsActive(DateTimeOffset now) => RevokedAt is null && now < ExpiresAt;

    public void Revoke(DateTimeOffset now, Guid? replacedBy = null)
    {
        RevokedAt ??= now;
        ReplacedByTokenId ??= replacedBy;
    }
}
