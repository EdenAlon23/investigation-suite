using InvestigationSuite.Core.Domain.Common;
using InvestigationSuite.Core.Domain.Enums;

namespace InvestigationSuite.Core.Domain.Entities;

/// <summary>
/// A registered piece of evidence. Content-addressed by SHA-256 computed at acquisition.
/// Identity fields (hash, size, acquisition data) are write-once: there are no setters that change them.
/// Every touch is recorded as a <see cref="CustodyEvent"/>; that list IS the chain of custody.
/// </summary>
public sealed class EvidenceItem : Entity
{
    private readonly List<CustodyEvent> _custody = [];

    private EvidenceItem() { }

    public EvidenceItem(
        Guid caseId,
        string evidenceNumber,
        EvidenceType type,
        string originalFileName,
        string storageUri,
        long sizeBytes,
        string sha256,
        Guid acquiredByUserId,
        DateTimeOffset acquiredAt,
        string acquisitionMethod,
        DateTimeOffset registeredAt)
    {
        if (sizeBytes < 0)
        {
            throw new DomainException("Size cannot be negative.");
        }

        CaseId = caseId;
        EvidenceNumber = Guard.NotBlank(evidenceNumber, nameof(evidenceNumber), 40);
        Type = type;
        OriginalFileName = Guard.NotBlank(originalFileName, nameof(originalFileName), 260);
        StorageUri = Guard.NotBlank(storageUri, nameof(storageUri), 1024);
        SizeBytes = sizeBytes;
        Sha256 = Guard.Sha256Hex(sha256, nameof(sha256));
        AcquiredByUserId = acquiredByUserId;
        AcquiredAt = Guard.Utc(acquiredAt, nameof(acquiredAt));
        AcquisitionMethod = Guard.NotBlank(acquisitionMethod, nameof(acquisitionMethod), 500);
        RegisteredAt = Guard.Utc(registeredAt, nameof(registeredAt));
        Status = EvidenceStatus.Registered;

        _custody.Add(CustodyEvent.Record(Id, CustodyAction.Acquired, acquiredByUserId, acquiredAt, Sha256, hashMatched: true, acquisitionMethod));
    }

    public Guid CaseId { get; private set; }

    /// <summary>Per-case sequence label (e.g. "E-0007"). Unique within a case, not globally.</summary>
    public string EvidenceNumber { get; private set; } = null!;
    public EvidenceType Type { get; private set; }
    public string OriginalFileName { get; private set; } = null!;

    /// <summary>Pointer to WORM/immutable blob storage. The DB stores metadata, never the evidence bytes.</summary>
    public string StorageUri { get; private set; } = null!;
    public long SizeBytes { get; private set; }

    /// <summary>Lowercase hex SHA-256 of the original bytes at acquisition.</summary>
    public string Sha256 { get; private set; } = null!;
    public Guid AcquiredByUserId { get; private set; }
    public DateTimeOffset AcquiredAt { get; private set; }
    public string AcquisitionMethod { get; private set; } = null!;
    public DateTimeOffset RegisteredAt { get; private set; }
    public EvidenceStatus Status { get; private set; }
    public SourceModule? ProducedBy { get; private set; }

    public InvestigationCase Case { get; private set; } = null!;
    public User AcquiredBy { get; private set; } = null!;
    public IReadOnlyCollection<CustodyEvent> Custody => _custody.AsReadOnly();

    /// <summary>
    /// Re-hash verification. A mismatch is recorded (never hidden) and blocks sealing: integrity failure
    /// must be visible in the custody chain for court.
    /// </summary>
    public CustodyEvent RecordVerification(Guid actorUserId, string recomputedSha256, DateTimeOffset at)
    {
        var normalized = Guard.Sha256Hex(recomputedSha256, nameof(recomputedSha256));
        var matched = string.Equals(normalized, Sha256, StringComparison.Ordinal);
        var evt = CustodyEvent.Record(Id, CustodyAction.Verified, actorUserId, at, normalized, matched, matched ? null : "HASH MISMATCH");
        _custody.Add(evt);
        if (matched && Status == EvidenceStatus.Registered)
        {
            Status = EvidenceStatus.Verified;
        }

        return evt;
    }
}
