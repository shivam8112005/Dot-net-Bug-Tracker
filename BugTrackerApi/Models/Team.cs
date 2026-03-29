namespace BugTrackerApi.Models
{
    public enum TeamMemberRole
    {
        Admin,
        Developer
    }

    public class Team
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public int CompanyId { get; set; }
        public int CreatedByUserId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public bool IsActive { get; set; } = true;

        public Company Company { get; set; } = null!;
        public User CreatedBy { get; set; } = null!;
        public ICollection<TeamMember> Members { get; set; } = new List<TeamMember>();
        public ICollection<Bug> Bugs { get; set; } = new List<Bug>();
        public ICollection<TeamInvitation> Invitations { get; set; } = new List<TeamInvitation>();
    }
}
