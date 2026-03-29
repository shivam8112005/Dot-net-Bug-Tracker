namespace BugTrackerApi.Models
{
    public enum InvitationType
    {
        Invitation,   // Admin invites Developer
        JoinRequest   // Developer requests to join
    }

    public enum InvitationStatus
    {
        Pending,
        Accepted,
        Rejected
    }

    public class TeamInvitation
    {
        public int Id { get; set; }
        public int TeamId { get; set; }
        public int UserId { get; set; }      // Who is being invited / who requested
        public int InitiatedByUserId { get; set; }  // Who sent invite / who receives join-request
        public InvitationType Type { get; set; }
        public InvitationStatus Status { get; set; } = InvitationStatus.Pending;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? RespondedAt { get; set; }

        public Team Team { get; set; } = null!;
        public User User { get; set; } = null!;
        public User InitiatedBy { get; set; } = null!;
    }
}
