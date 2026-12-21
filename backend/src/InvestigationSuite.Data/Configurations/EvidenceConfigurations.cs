using InvestigationSuite.Core.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace InvestigationSuite.Data.Configurations;

internal sealed class EvidenceItemConfiguration : IEntityTypeConfiguration<EvidenceItem>
{
    public void Configure(EntityTypeBuilder<EvidenceItem> b)
    {
        b.ToTable("evidence_items", t =>
        {
            t.HasCheckConstraint("ck_evidence_sha256_hex", "sha256 ~ '^[0-9a-f]{64}$'");
            t.HasCheckConstraint("ck_evidence_size_nonneg", "size_bytes >= 0");
        });
        b.HasKey(x => x.Id);
        b.Property(x => x.EvidenceNumber).HasMaxLength(40).IsRequired();
        b.HasIndex(x => new { x.CaseId, x.EvidenceNumber }).IsUnique(); // E-0001 is unique per case; also serves "evidence of case C"
        b.Property(x => x.OriginalFileName).HasMaxLength(260).IsRequired();
        b.Property(x => x.StorageUri).HasMaxLength(1024).IsRequired();
        b.Property(x => x.Sha256).HasMaxLength(64).IsFixedLength().IsRequired();
        b.HasIndex(x => x.Sha256); // "have we seen this exact file before, in any case?" (dedup + cross-case link)
        b.Property(x => x.AcquisitionMethod).HasMaxLength(500).IsRequired();
        b.HasOne(x => x.AcquiredBy).WithMany().HasForeignKey(x => x.AcquiredByUserId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(x => x.AcquiredByUserId);
        b.HasMany(x => x.Custody).WithOne(x => x.EvidenceItem).HasForeignKey(x => x.EvidenceItemId).OnDelete(DeleteBehavior.Restrict);
        b.Navigation(x => x.Custody).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

internal sealed class CustodyEventConfiguration : IEntityTypeConfiguration<CustodyEvent>
{
    public void Configure(EntityTypeBuilder<CustodyEvent> b)
    {
        b.ToTable("custody_events");
        b.HasKey(x => x.Id);
        b.Property(x => x.Id).UseIdentityAlwaysColumn(); // GENERATED ALWAYS: the app cannot pick ids
        b.Property(x => x.Sha256AtEvent).HasMaxLength(64).IsFixedLength().IsRequired();
        b.Property(x => x.Notes).HasMaxLength(2000);
        b.HasIndex(x => new { x.EvidenceItemId, x.OccurredAt }); // render one item's chain in order
        b.HasOne(x => x.Actor).WithMany().HasForeignKey(x => x.ActorUserId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(x => x.ActorUserId);
    }
}
