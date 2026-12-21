using InvestigationSuite.Core.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace InvestigationSuite.Data.Configurations;

internal sealed class CaseConfiguration : IEntityTypeConfiguration<InvestigationCase>
{
    public void Configure(EntityTypeBuilder<InvestigationCase> b)
    {
        b.ToTable("cases");
        b.HasKey(x => x.Id);
        b.Property(x => x.CaseNumber).HasMaxLength(40).IsRequired();
        b.HasIndex(x => x.CaseNumber).IsUnique();
        b.Property(x => x.Title).HasMaxLength(200).IsRequired();
        b.Property(x => x.Description).HasMaxLength(4000);
        b.HasIndex(x => new { x.Status, x.UpdatedAt }); // dashboard: "active cases, most recently touched first"
        b.Property(x => x.RowVersion).IsRowVersion();   // Npgsql maps uint IsRowVersion to xmin

        // Restrict, never Cascade, from users to case data: deleting a user must not delete investigation records.
        b.HasOne(x => x.LeadInvestigator).WithMany().HasForeignKey(x => x.LeadInvestigatorId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(x => x.LeadInvestigatorId);

        b.HasMany(x => x.Members).WithOne(x => x.Case).HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.Restrict);
        b.HasMany(x => x.Evidence).WithOne(x => x.Case).HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.Restrict);
        b.Navigation(x => x.Members).UsePropertyAccessMode(PropertyAccessMode.Field);
        b.Navigation(x => x.Evidence).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

internal sealed class CaseMemberConfiguration : IEntityTypeConfiguration<CaseMember>
{
    public void Configure(EntityTypeBuilder<CaseMember> b)
    {
        b.ToTable("case_members");
        b.HasKey(x => new { x.CaseId, x.UserId }); // the authorization check "is user U in case C" is a PK lookup
        b.HasIndex(x => x.UserId);                 // "my cases" list
        b.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}
