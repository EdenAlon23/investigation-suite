using System.Security.Cryptography;
using System.Text;
using InvestigationSuite.Core.Domain.Common;

namespace InvestigationSuite.Core.Domain.Entities;

/// <summary>
/// Append-only, hash-chained audit record. Hash = SHA-256(PreviousHash || canonical fields).
/// Altering or deleting any row breaks every later hash, so tampering is DETECTABLE even by a DBA.
/// The DB additionally blocks UPDATE/DELETE with a trigger (see migration) — prevention + detection.
///
/// No FK to Case on purpose: we audit access attempts to cases that don't exist / the user can't see,
/// and the audit trail must outlive any business row.
/// </summary>
public sealed class AuditEntry
{
    private AuditEntry() { }

    public long Id { get; private set; }
    public DateTimeOffset OccurredAt { get; private set; }
    public Guid? ActorUserId { get; private set; }         // null for anonymous (e.g. failed login)
    public string Action { get; private set; } = null!;    // "case.view", "evidence.register", "auth.login.failed"
    public string TargetType { get; private set; } = null!;
    public string? TargetId { get; private set; }
    public Guid? CaseId { get; private set; }
    public bool Succeeded { get; private set; }
    public string? IpAddress { get; private set; }
    public string? CorrelationId { get; private set; }
    public string? DetailsJson { get; private set; }
    public string PreviousHash { get; private set; } = null!;
    public string Hash { get; private set; } = null!;

    public const string GenesisHash = "0000000000000000000000000000000000000000000000000000000000000000";

    public static AuditEntry Create(
        string previousHash,
        DateTimeOffset occurredAt,
        Guid? actorUserId,
        string action,
        string targetType,
        string? targetId,
        Guid? caseId,
        bool succeeded,
        string? ipAddress,
        string? correlationId,
        string? detailsJson)
    {
        var entry = new AuditEntry
        {
            PreviousHash = Guard.Sha256Hex(previousHash, nameof(previousHash)),
            OccurredAt = Guard.Utc(occurredAt, nameof(occurredAt)),
            ActorUserId = actorUserId,
            Action = Guard.NotBlank(action, nameof(action), 100),
            TargetType = Guard.NotBlank(targetType, nameof(targetType), 100),
            TargetId = targetId,
            CaseId = caseId,
            Succeeded = succeeded,
            IpAddress = ipAddress,
            CorrelationId = correlationId,
            DetailsJson = detailsJson,
        };
        entry.Hash = entry.ComputeHash();
        return entry;
    }

    /// <summary>Recompute from fields; used by the verifier job that walks the chain.</summary>
    public string ComputeHash()
    {
        // Unit separator (U+001F) between fields prevents ambiguity ("ab"+"c" vs "a"+"bc").
        var canonical = string.Join('\u001F',
            PreviousHash,
            OccurredAt.UtcDateTime.ToString("O", System.Globalization.CultureInfo.InvariantCulture),
            ActorUserId?.ToString() ?? string.Empty,
            Action,
            TargetType,
            TargetId ?? string.Empty,
            CaseId?.ToString() ?? string.Empty,
            Succeeded ? "1" : "0",
            IpAddress ?? string.Empty,
            CorrelationId ?? string.Empty,
            DetailsJson ?? string.Empty);
        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(canonical)));
    }
}
