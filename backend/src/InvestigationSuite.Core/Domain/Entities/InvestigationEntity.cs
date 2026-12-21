using InvestigationSuite.Core.Domain.Common;
using InvestigationSuite.Core.Domain.Enums;

namespace InvestigationSuite.Core.Domain.Entities;

/// <summary>
/// A node in the case graph: wallet, IBAN, phone, person, exchange, money changer, etc.
/// Named InvestigationEntity (not "Entity") to avoid clashing with the base class and EF's own vocabulary.
///
/// Scoped to a Case (isolation + need-to-know), but <see cref="NormalizedValue"/> is indexed globally per Kind,
/// so "this wallet also appears in case X" is a single index seek — the cross-case link analysts care about.
/// </summary>
public sealed class InvestigationEntity : Entity
{
    private readonly List<EntitySource> _sources = [];

    private InvestigationEntity() { }

    public InvestigationEntity(Guid caseId, EntityKind kind, string displayName, string normalizedValue, DateTimeOffset createdAt)
    {
        CaseId = caseId;
        Kind = kind;
        DisplayName = Guard.NotBlank(displayName, nameof(displayName), 300);
        NormalizedValue = Guard.NotBlank(normalizedValue, nameof(normalizedValue), 300);
        CreatedAt = Guard.Utc(createdAt, nameof(createdAt));
    }

    public Guid CaseId { get; private set; }
    public EntityKind Kind { get; private set; }
    public string DisplayName { get; private set; } = null!;

    /// <summary>Canonical form used for matching: IBAN without spaces/uppercase, E.164 phone, checksummed/lowercased address.</summary>
    public string NormalizedValue { get; private set; } = null!;

    /// <summary>Kind-specific extras (chain, bank code, label source...) as jsonb. Typed columns are for what we query on.</summary>
    public string? AttributesJson { get; private set; }

    /// <summary>0–100 analyst/heuristic score. Nullable: "not scored" differs from "scored 0".</summary>
    public decimal? RiskScore { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }

    public InvestigationCase Case { get; private set; } = null!;
    public IReadOnlyCollection<EntitySource> Sources => _sources.AsReadOnly();

    /// <summary>Every entity must cite at least one piece of evidence. No source = an unsupported claim in court.</summary>
    public void AddSource(Guid evidenceItemId, string locator, SourceModule module, decimal confidence, DateTimeOffset at)
    {
        if (confidence is < 0 or > 1)
        {
            throw new DomainException("Confidence must be between 0 and 1.");
        }

        _sources.Add(new EntitySource(Id, evidenceItemId, Guard.NotBlank(locator, nameof(locator), 500), module, confidence, at));
    }
}

/// <summary>Provenance join: which evidence item (and where inside it) supports an entity. Many-to-many Entity ↔ Evidence.</summary>
public sealed class EntitySource
{
    private EntitySource() { }

    internal EntitySource(Guid entityId, Guid evidenceItemId, string locator, SourceModule module, decimal confidence, DateTimeOffset extractedAt)
    {
        EntityId = entityId;
        EvidenceItemId = evidenceItemId;
        Locator = locator;
        Module = module;
        Confidence = confidence;
        ExtractedAt = Guard.Utc(extractedAt, nameof(extractedAt));
    }

    public Guid EntityId { get; private set; }
    public Guid EvidenceItemId { get; private set; }

    /// <summary>Where in the evidence: "page 3, row 17", "txid:…/vout:1", "History.sqlite:urls#4412".</summary>
    public string Locator { get; private set; } = null!;
    public SourceModule Module { get; private set; }
    public decimal Confidence { get; private set; }
    public DateTimeOffset ExtractedAt { get; private set; }

    public InvestigationEntity Entity { get; private set; } = null!;
    public EvidenceItem EvidenceItem { get; private set; } = null!;
}
