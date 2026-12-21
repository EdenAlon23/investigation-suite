using InvestigationSuite.Core.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace InvestigationSuite.Data.Configurations;

internal sealed class AuditEntryConfiguration : IEntityTypeConfiguration<AuditEntry>
{
    public void Configure(EntityTypeBuilder<AuditEntry> b)
    {
        b.ToTable("audit_entries");
        b.HasKey(x => x.Id);
        b.Property(x => x.Id).UseIdentityAlwaysColumn();
        b.Property(x => x.Action).HasMaxLength(100).IsRequired();
        b.Property(x => x.TargetType).HasMaxLength(100).IsRequired();
        b.Property(x => x.TargetId).HasMaxLength(100);
        b.Property(x => x.IpAddress).HasMaxLength(45); // fits IPv6 text form
        b.Property(x => x.CorrelationId).HasMaxLength(64);
        b.Property(x => x.DetailsJson).HasColumnType("jsonb");
        b.Property(x => x.PreviousHash).HasMaxLength(64).IsFixedLength().IsRequired();
        b.Property(x => x.Hash).HasMaxLength(64).IsFixedLength().IsRequired();
        b.HasIndex(x => x.Hash).IsUnique();

        // Auditor queries: by case over time, by actor over time. BRIN would also suit OccurredAt (append-only, naturally ordered).
        b.HasIndex(x => new { x.CaseId, x.OccurredAt });
        b.HasIndex(x => new { x.ActorUserId, x.OccurredAt });

        // FK to users (actors are never deleted) but deliberately none to cases — see AuditEntry remarks.
        b.HasOne<User>().WithMany().HasForeignKey(x => x.ActorUserId).OnDelete(DeleteBehavior.Restrict);
    }
}
