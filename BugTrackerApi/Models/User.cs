namespace BugTrackerApi.Models
{
    public class User
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public int CompanyId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public Company Company { get; set; } = null!;
        public ICollection<Bug> PersonalBugs { get; set; } = new List<Bug>();
        public ICollection<TeamMember> TeamMemberships { get; set; } = new List<TeamMember>();
    }
}
