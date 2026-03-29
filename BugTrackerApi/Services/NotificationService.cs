using BugTrackerApi.Data;
using BugTrackerApi.DTOs;
using BugTrackerApi.Models;
using Microsoft.EntityFrameworkCore;

namespace BugTrackerApi.Services
{
    public interface INotificationService
    {
        Task<NotificationSummaryDto> GetSummaryAsync(int userId);
    }

    public class NotificationService : INotificationService
    {
        private readonly AppDbContext _db;
        public NotificationService(AppDbContext db) => _db = db;

        public async Task<NotificationSummaryDto> GetSummaryAsync(int userId)
        {
            // Invitations sent to this user (admin invited developer)
            var pendingInvitations = await _db.TeamInvitations
                .Include(i => i.Team)
                .Include(i => i.User)
                .Include(i => i.InitiatedBy)
                .Where(i => i.UserId == userId
                    && i.Type == InvitationType.Invitation
                    && i.Status == InvitationStatus.Pending)
                .ToListAsync();

            // Join requests for teams where this user is admin
            var adminTeamIds = await _db.TeamMembers
                .Where(tm => tm.UserId == userId && tm.Role == TeamMemberRole.Admin)
                .Select(tm => tm.TeamId)
                .ToListAsync();

            var pendingJoinRequests = await _db.TeamInvitations
                .Include(i => i.Team)
                .Include(i => i.User)
                .Include(i => i.InitiatedBy)
                .Where(i => adminTeamIds.Contains(i.TeamId)
                    && i.Type == InvitationType.JoinRequest
                    && i.Status == InvitationStatus.Pending)
                .ToListAsync();

            // Bugs awaiting admin approval
            var pendingApprovals = await _db.Bugs
                .Include(b => b.CreatedBy)
                .Include(b => b.AssignedTo)
                .Include(b => b.Team)
                .Where(b => adminTeamIds.Contains(b.TeamId ?? -1)
                    && b.Status == BugStatus.CompletedRequest)
                .ToListAsync();

            return new NotificationSummaryDto
            {
                PendingInvitationsCount = pendingInvitations.Count,
                PendingJoinRequestsCount = pendingJoinRequests.Count,
                PendingBugApprovalsCount = pendingApprovals.Count,
                PendingInvitations = pendingInvitations.Select(MapInvitation).ToList(),
                PendingJoinRequests = pendingJoinRequests.Select(MapInvitation).ToList(),
                PendingBugApprovals = pendingApprovals.Select(MapBug).ToList()
            };
        }

        private static TeamInvitationDto MapInvitation(TeamInvitation i) => new TeamInvitationDto
        {
            Id = i.Id,
            TeamId = i.TeamId,
            TeamName = i.Team?.Name ?? "",
            UserId = i.UserId,
            UserName = i.User?.Name ?? "",
            UserEmail = i.User?.Email ?? "",
            Type = i.Type.ToString(),
            Status = i.Status.ToString(),
            CreatedAt = i.CreatedAt,
            InitiatedByName = i.InitiatedBy?.Name ?? ""
        };

        private static BugDto MapBug(Bug b) => new BugDto
        {
            Id = b.Id,
            Title = b.Title,
            Description = b.Description,
            Type = b.Type.ToString(),
            Status = b.Status.ToString(),
            Priority = b.Priority.ToString(),
            CreatedByUserId = b.CreatedByUserId,
            CreatedByName = b.CreatedBy?.Name ?? "",
            AssignedToUserId = b.AssignedToUserId,
            AssignedToName = b.AssignedTo?.Name,
            TeamId = b.TeamId,
            TeamName = b.Team?.Name,
            CreatedAt = b.CreatedAt,
            UpdatedAt = b.UpdatedAt,
            DueDate = b.DueDate
        };
    }
}
