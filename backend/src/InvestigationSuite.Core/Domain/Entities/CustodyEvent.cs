using InvestigationSuite.Core.Domain.Common;
using InvestigationSuite.Core.Domain.Enums;

namespace InvestigationSuite.Core.Domain.Entities;

/// <summary>
/// One link in the chain of custody: who did what to which evidence item, when, and what the hash was at that moment.
/// Append-only (no update/delete methods; DB trigger enforces it too).
/// </summary>
public sealed class CustodyEvent
{
    private CustodyEvent() { }

    public long Id { get; private set; } // bigint identity: strict insertion order per table
    public Guid EvidenceItemId { get; private set; }
    public CustodyAction Action { get; private set; }
    public Guid ActorUserId { get; private set; }
    public DateTimeOffset OccurredAt { get; private set; }
    public string Sha256AtEvent { get; private set; } = null!;
    public bool HashMatched { get; private set; }
    public string? Notes { get; private set; }

    public EvidenceItem EvidenceItem { get; private set; } = null!;
    public User Actor { get; private set; } = null!;

    public static CustodyEvent Record(Guid evidenceItemId, CustodyAction action, Guid actorUserId, DateTimeOffset at, string sha256, bool hashMatched, string? notes) =>
        new()
        {
            EvidenceItemId = evidenceItemId,
            Action = action,
            ActorUserId = actorUserId,
            OccurredAt = Guard.Utc(at, nameof(at)),
            Sha256AtEvent = Guard.Sha256Hex(sha256, nameof(sha256)),
            HashMatched = hashMatched,
            Notes = notes is null ? null : Guard.NotBlank(notes, nameof(notes), 2000),
        };
}
