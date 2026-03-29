using Microsoft.EntityFrameworkCore;
using BugTrackerApi.Models;

namespace BugTrackerApi.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<Company> Companies { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<Team> Teams { get; set; }
        public DbSet<TeamMember> TeamMembers { get; set; }
        public DbSet<TeamInvitation> TeamInvitations { get; set; }
        public DbSet<Bug> Bugs { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Company
            modelBuilder.Entity<Company>(e =>
            {
                e.HasKey(c => c.Id);
                e.Property(c => c.Name).IsRequired().HasMaxLength(200);
                e.HasIndex(c => c.Name).IsUnique();
            });

            // User
            modelBuilder.Entity<User>(e =>
            {
                e.HasKey(u => u.Id);
                e.Property(u => u.Email).IsRequired().HasMaxLength(300);
                e.HasIndex(u => u.Email).IsUnique();
                e.Property(u => u.Name).IsRequired().HasMaxLength(200);
                e.HasOne(u => u.Company)
                 .WithMany(c => c.Users)
                 .HasForeignKey(u => u.CompanyId)
                 .OnDelete(DeleteBehavior.Restrict);
            });

            // Team
            modelBuilder.Entity<Team>(e =>
            {
                e.HasKey(t => t.Id);
                e.Property(t => t.Name).IsRequired().HasMaxLength(200);
                e.HasOne(t => t.Company)
                 .WithMany(c => c.Teams)
                 .HasForeignKey(t => t.CompanyId)
                 .OnDelete(DeleteBehavior.Restrict);
                e.HasOne(t => t.CreatedBy)
                 .WithMany()
                 .HasForeignKey(t => t.CreatedByUserId)
                 .OnDelete(DeleteBehavior.Restrict);
            });

            // TeamMember
            modelBuilder.Entity<TeamMember>(e =>
            {
                e.HasKey(tm => tm.Id);
                e.HasIndex(tm => new { tm.TeamId, tm.UserId }).IsUnique();
                e.HasOne(tm => tm.Team)
                 .WithMany(t => t.Members)
                 .HasForeignKey(tm => tm.TeamId)
                 .OnDelete(DeleteBehavior.Cascade);
                e.HasOne(tm => tm.User)
                 .WithMany(u => u.TeamMemberships)
                 .HasForeignKey(tm => tm.UserId)
                 .OnDelete(DeleteBehavior.Restrict);
            });

            // TeamInvitation
            modelBuilder.Entity<TeamInvitation>(e =>
            {
                e.HasKey(ti => ti.Id);
                e.HasOne(ti => ti.Team)
                 .WithMany(t => t.Invitations)
                 .HasForeignKey(ti => ti.TeamId)
                 .OnDelete(DeleteBehavior.Cascade);
                e.HasOne(ti => ti.User)
                 .WithMany()
                 .HasForeignKey(ti => ti.UserId)
                 .OnDelete(DeleteBehavior.Restrict);
                e.HasOne(ti => ti.InitiatedBy)
                 .WithMany()
                 .HasForeignKey(ti => ti.InitiatedByUserId)
                 .OnDelete(DeleteBehavior.Restrict);
            });

            // Bug
            modelBuilder.Entity<Bug>(e =>
            {
                e.HasKey(b => b.Id);
                e.Property(b => b.Title).IsRequired().HasMaxLength(500);
                e.HasOne(b => b.CreatedBy)
                 .WithMany(u => u.PersonalBugs)
                 .HasForeignKey(b => b.CreatedByUserId)
                 .OnDelete(DeleteBehavior.Restrict);
                e.HasOne(b => b.AssignedTo)
                 .WithMany()
                 .HasForeignKey(b => b.AssignedToUserId)
                 .OnDelete(DeleteBehavior.Restrict)
                 .IsRequired(false);
                e.HasOne(b => b.Team)
                 .WithMany(t => t.Bugs)
                 .HasForeignKey(b => b.TeamId)
                 .OnDelete(DeleteBehavior.Cascade)
                 .IsRequired(false);
            });
        }
    }
}
