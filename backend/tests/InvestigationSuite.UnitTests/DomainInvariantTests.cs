using InvestigationSuite.Core.Domain.Common;
using InvestigationSuite.Core.Domain.Entities;
using InvestigationSuite.Core.Domain.Enums;

namespace InvestigationSuite.UnitTests;

public sealed class DomainInvariantTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 21, 12, 0, 0, TimeSpan.Zero);
    private const string HashA = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"; // SHA-256 of empty input
    private const string HashB = "a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3"; // SHA-256 of "123"

    private static EvidenceItem NewEvidence() =>
        new(Guid.CreateVersion7(), "E-0001", EvidenceType.BankStatement, "statement.pdf", "blob://evidence/1",
            1024, HashA.ToUpperInvariant(), Guid.CreateVersion7(), Now, "Synthetic test upload", Now);

    [Fact]
    public void Evidence_normalizes_hash_and_starts_custody_chain()
    {
        var evidence = NewEvidence();

        Assert.Equal(HashA, evidence.Sha256);
        var first = Assert.Single(evidence.Custody);
        Assert.Equal(CustodyAction.Acquired, first.Action);
    }

    [Theory]
    [InlineData("")]
    [InlineData("abc")]
    [InlineData("zz0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855")]
    public void Evidence_rejects_invalid_hash(string badHash)
    {
        Assert.Throws<DomainException>(() =>
            new EvidenceItem(Guid.NewGuid(), "E-1", EvidenceType.File, "f", "blob://x", 1, badHash, Guid.NewGuid(), Now, "m", Now));
    }

    [Fact]
    public void Verification_mismatch_is_recorded_and_status_unchanged()
    {
        var evidence = NewEvidence();

        var evt = evidence.RecordVerification(Guid.CreateVersion7(), HashB, Now.AddHours(1));

        Assert.False(evt.HashMatched);
        Assert.Equal(EvidenceStatus.Registered, evidence.Status);
        Assert.Equal(2, evidence.Custody.Count);
    }

    [Fact]
    public void Verification_match_marks_verified()
    {
        var evidence = NewEvidence();

        evidence.RecordVerification(Guid.CreateVersion7(), HashA, Now.AddHours(1));

        Assert.Equal(EvidenceStatus.Verified, evidence.Status);
    }

    [Fact]
    public void Non_utc_timestamps_are_rejected()
    {
        var israelTime = new DateTimeOffset(2026, 12, 21, 14, 0, 0, TimeSpan.FromHours(2));
        Assert.Throws<DomainException>(() => new InvestigationCase("IS-1", "t", CaseClassification.Internal, Guid.NewGuid(), israelTime));
    }

    [Fact]
    public void New_case_has_lead_as_member()
    {
        var lead = Guid.CreateVersion7();
        var c = new InvestigationCase("IS-2026-000001", "Synthetic structuring case", CaseClassification.Restricted, lead, Now);

        var member = Assert.Single(c.Members);
        Assert.Equal(lead, member.UserId);
        Assert.Equal(CaseMemberRole.Lead, member.Role);
    }

    [Fact]
    public void Audit_chain_detects_tampering()
    {
        var first = AuditEntry.Create(AuditEntry.GenesisHash, Now, null, "auth.login.failed", "user", null, null, false, "203.0.113.7", null, null);
        var second = AuditEntry.Create(first.Hash, Now.AddSeconds(1), Guid.CreateVersion7(), "case.view", "case", "IS-1", null, true, null, null, null);

        Assert.Equal(first.Hash, first.ComputeHash());
        Assert.Equal(first.Hash, second.PreviousHash);
        Assert.NotEqual(first.Hash, second.Hash);
    }
}
