using InvestigationSuite.Core.Domain.Common;
using InvestigationSuite.Core.Domain.Enums;

namespace InvestigationSuite.Core.Domain.Entities;

/// <summary>
/// A directed, typed edge between two entities of the SAME case: a transfer, ownership, a call, etc.
/// Amount + Asset make it usable for fund-flow (ChainTrace) and bank-flow (Module B) without separate tables.
/// </summary>
public sealed class Relationship : Entity
{
    private Relationship() { }

    public Relationship(
        Guid caseId,
        Guid sourceEntityId,
        Guid targetEntityId,
        RelationshipType type,
        Guid evidenceItemId,
        SourceModule producedBy,
        decimal confidence,
        DateTimeOffset createdAt,
        DateTimeOffset? occurredAt = null,
        decimal? amount = null,
        string? asset = null,
        string? externalReference = null)
    {
        if (type == RelationshipType.SameAs && sourceEntityId == targetEntityId)
        {
            throw new DomainException("An entity cannot be SameAs itself.");
        }

        if (amount is < 0)
        {
            throw new DomainException("Amount cannot be negative; direction is expressed by source → target.");
        }

        if (confidence is < 0 or > 1)
        {
            throw new DomainException("Confidence must be between 0 and 1.");
        }

        CaseId = caseId;
        SourceEntityId = sourceEntityId;
        TargetEntityId = targetEntityId;
        Type = type;
        EvidenceItemId = evidenceItemId;
        ProducedBy = producedBy;
        Confidence = confidence;
        CreatedAt = Guard.Utc(createdAt, nameof(createdAt));
        OccurredAt = occurredAt is null ? null : Guard.Utc(occurredAt.Value, nameof(occurredAt));
        Amount = amount;
        Asset = asset?.Trim().ToUpperInvariant();
        ExternalReference = externalReference?.Trim();
    }

    public Guid CaseId { get; private set; }
    public Guid SourceEntityId { get; private set; }
    public Guid TargetEntityId { get; private set; }
    public RelationshipType Type { get; private set; }

    /// <summary>Required provenance: the evidence item this edge was derived from.</summary>
    public Guid EvidenceItemId { get; private set; }
    public SourceModule ProducedBy { get; private set; }
    public decimal Confidence { get; private set; }
    public DateTimeOffset? OccurredAt { get; private set; }

    /// <summary>numeric(38,18): exact decimal, enough for 18-decimal ERC-20 tokens. Never float for money.</summary>
    public decimal? Amount { get; private set; }

    /// <summary>"ILS", "USD", "BTC", "USDT-TRC20"…</summary>
    public string? Asset { get; private set; }

    /// <summary>txid, bank transaction reference, call record id.</summary>
    public string? ExternalReference { get; private set; }
    public string? AttributesJson { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }

    public InvestigationCase Case { get; private set; } = null!;
    public InvestigationEntity SourceEntity { get; private set; } = null!;
    public InvestigationEntity TargetEntity { get; private set; } = null!;
    public EvidenceItem EvidenceItem { get; private set; } = null!;
}
