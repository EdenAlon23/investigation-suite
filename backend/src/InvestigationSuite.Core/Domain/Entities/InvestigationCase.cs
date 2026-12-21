using InvestigationSuite.Core.Domain.Common;
using InvestigationSuite.Core.Domain.Enums;

namespace InvestigationSuite.Core.Domain.Entities;

/// <summary>
/// Aggregate root of an investigation. Every module (ChainTrace, bank statements, timeline, extractor)
/// attaches its output to a Case through Evidence, Entities and Relationships.
/// </summary>
public sealed class InvestigationCase : Entity
{
    private readonly List<CaseMember> _members = [];
    private readonly List<EvidenceItem> _evidence = [];

    private InvestigationCase() { }

    public InvestigationCase(string caseNumber, string title, CaseClassification classification, Guid leadInvestigatorId, DateTimeOffset createdAt)
    {
        CaseNumber = Guard.NotBlank(caseNumber, nameof(caseNumber), 40);
        Title = Guard.NotBlank(title, nameof(title), 200);
        Classification = classification;
        LeadInvestigatorId = leadInvestigatorId;
        CreatedAt = Guard.Utc(createdAt, nameof(createdAt));
        UpdatedAt = CreatedAt;
        Status = CaseStatus.Open;
        _members.Add(new CaseMember(Id, leadInvestigatorId, CaseMemberRole.Lead, createdAt));
    }

    /// <summary>Human-facing identifier (e.g. "IS-2026-000123"). Unique. The Guid stays the technical key.</summary>
    public string CaseNumber { get; private set; } = null!;
    public string Title { get; private set; } = null!;
    public string? Description { get; private set; }
    public CaseStatus Status { get; private set; }
    public CaseClassification Classification { get; private set; }
    public Guid LeadInvestigatorId { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; }
    public DateTimeOffset? ClosedAt { get; private set; }

    /// <summary>Optimistic concurrency token, mapped to PostgreSQL's xmin system column (no extra column needed).</summary>
    public uint RowVersion { get; private set; }

    public User LeadInvestigator { get; private set; } = null!;
    public IReadOnlyCollection<CaseMember> Members => _members.AsReadOnly();
    public IReadOnlyCollection<EvidenceItem> Evidence => _evidence.AsReadOnly();

    public void Close(DateTimeOffset now)
    {
        if (Status is CaseStatus.Closed or CaseStatus.Archived)
        {
            throw new DomainException("Case is already closed.");
        }

        Status = CaseStatus.Closed;
        ClosedAt = now;
        UpdatedAt = now;
    }
}

/// <summary>
/// Case-level ACL (need-to-know). Global role says WHAT you may do; membership says WHERE.
/// An Investigator who is not a member of a Restricted case sees nothing about it.
/// </summary>
public sealed class CaseMember
{
    private CaseMember() { }

    public CaseMember(Guid caseId, Guid userId, CaseMemberRole role, DateTimeOffset addedAt)
    {
        CaseId = caseId;
        UserId = userId;
        Role = role;
        AddedAt = Guard.Utc(addedAt, nameof(addedAt));
    }

    public Guid CaseId { get; private set; }
    public Guid UserId { get; private set; }
    public CaseMemberRole Role { get; private set; }
    public DateTimeOffset AddedAt { get; private set; }

    public InvestigationCase Case { get; private set; } = null!;
    public User User { get; private set; } = null!;
}
