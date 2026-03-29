namespace BugTrackerApi.Models
{
    public enum BugType
    {
        Personal,
        Team
    }

    public enum BugStatus
    {
        Open,
        InProgress,
        CompletedRequest,
        ApprovedCompleted,
        Closed
    }

    public enum BugPriority
    {
        Low,
        Medium,
        High,
        Critical
    }

    public class Bug
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public BugType Type { get; set; }
        public BugStatus Status { get; set; } = BugStatus.Open;
        public BugPriority Priority { get; set; } = BugPriority.Medium;
        public int CreatedByUserId { get; set; }
        public int? AssignedToUserId { get; set; }
        public int? TeamId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        public DateTime? DueDate { get; set; }

        public User CreatedBy { get; set; } = null!;
        public User? AssignedTo { get; set; }
        public Team? Team { get; set; }
    }
}
