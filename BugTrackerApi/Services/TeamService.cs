using BugTrackerApi.Data;
using BugTrackerApi.DTOs;
using BugTrackerApi.Models;
using Microsoft.EntityFrameworkCore;

namespace BugTrackerApi.Services
{
    public interface ITeamService
    {
        Task<TeamDto> CreateTeamAsync(int userId, CreateTeamDto dto);
        Task<List<TeamDto>> GetMyTeamsAsync(int userId);
        Task<TeamDto> GetTeamByIdAsync(int teamId, int userId);
        Task<List<UserDto>> GetCompanyUsersAsync(int userId, int teamId);
        Task InviteUserAsync(int adminUserId, InviteUserDto dto);
        Task JoinRequestAsync(int userId, JoinRequestDto dto);
        Task RespondToInvitationAsync(int userId, RespondInvitationDto dto);
        Task RespondToJoinRequestAsync(int adminUserId, RespondInvitationDto dto);
        Task DisbandTeamAsync(int adminUserId, int teamId);
    }

    public class TeamService : ITeamService
    {
        private readonly AppDbContext _db;
        public TeamService(AppDbContext db) => _db = db;

        public async Task<TeamDto> CreateTeamAsync(int userId, CreateTeamDto dto)
        {
            var user = await _db.Users.FindAsync(userId) ?? throw new KeyNotFoundException("User not found.");

            var team = new Team
            {
                Name = dto.Name,
                Description = dto.Description,
                CompanyId = user.CompanyId,
                CreatedByUserId = userId
            };
            _db.Teams.Add(team);
            await _db.SaveChangesAsync();

            // Creator becomes Admin
            _db.TeamMembers.Add(new TeamMember { TeamId = team.Id, UserId = userId, Role = TeamMemberRole.Admin });

            // Invite any initial members
            foreach (var invitedId in dto.InvitedUserIds)
            {
                var inv = new TeamInvitation
                {
                    TeamId = team.Id,
                    UserId = invitedId,
                    InitiatedByUserId = userId,
                    Type = InvitationType.Invitation
                };
                _db.TeamInvitations.Add(inv);
            }
            await _db.SaveChangesAsync();

            return await GetTeamByIdAsync(team.Id, userId);
        }

        public async Task<List<TeamDto>> GetMyTeamsAsync(int userId)
        {
            var memberships = await _db.TeamMembers
                .Where(tm => tm.UserId == userId)
                .Select(tm => tm.TeamId)
                .ToListAsync();

            var teams = await _db.Teams
                .Include(t => t.Members).ThenInclude(m => m.User)
                .Include(t => t.CreatedBy)
                .Where(t => memberships.Contains(t.Id) && t.IsActive)
                .ToListAsync();

            return teams.Select(t => MapTeam(t, userId)).ToList();
        }

        public async Task<TeamDto> GetTeamByIdAsync(int teamId, int userId)
        {
            var team = await _db.Teams
                .Include(t => t.Members).ThenInclude(m => m.User)
                .Include(t => t.CreatedBy)
                .FirstOrDefaultAsync(t => t.Id == teamId)
                ?? throw new KeyNotFoundException("Team not found.");
            return MapTeam(team, userId);
        }

        public async Task<List<UserDto>> GetCompanyUsersAsync(int userId, int teamId)
        {
            var user = await _db.Users.FindAsync(userId) ?? throw new KeyNotFoundException();
            var existingMemberIds = await _db.TeamMembers
                .Where(tm => tm.TeamId == teamId)
                .Select(tm => tm.UserId)
                .ToListAsync();

            return await _db.Users
                .Where(u => u.CompanyId == user.CompanyId && !existingMemberIds.Contains(u.Id))
                .Select(u => new UserDto { Id = u.Id, Name = u.Name, Email = u.Email, CompanyId = u.CompanyId })
                .ToListAsync();
        }

        public async Task InviteUserAsync(int adminUserId, InviteUserDto dto)
        {
            await EnsureAdminAsync(adminUserId, dto.TeamId);
            var targetUser = await _db.Users.FindAsync(dto.UserId) ?? throw new KeyNotFoundException("User not found.");
            
            if (await _db.TeamMembers.AnyAsync(tm => tm.TeamId == dto.TeamId && tm.UserId == dto.UserId))
                throw new InvalidOperationException("User is already a team member.");

            if (await _db.TeamInvitations.AnyAsync(ti => ti.TeamId == dto.TeamId && ti.UserId == dto.UserId && ti.Status == InvitationStatus.Pending))
                throw new InvalidOperationException("Invitation already pending.");

            _db.TeamInvitations.Add(new TeamInvitation
            {
                TeamId = dto.TeamId,
                UserId = dto.UserId,
                InitiatedByUserId = adminUserId,
                Type = InvitationType.Invitation
            });
            await _db.SaveChangesAsync();
        }

        public async Task JoinRequestAsync(int userId, JoinRequestDto dto)
        {
            var team = await _db.Teams.Include(t => t.Members)
                .FirstOrDefaultAsync(t => t.Id == dto.TeamId) ?? throw new KeyNotFoundException("Team not found.");

            var user = await _db.Users.FindAsync(userId)!;
            if (user!.CompanyId != team.CompanyId)
                throw new InvalidOperationException("Team belongs to a different company.");

            if (team.Members.Any(m => m.UserId == userId))
                throw new InvalidOperationException("Already a member.");

            if (await _db.TeamInvitations.AnyAsync(ti => ti.TeamId == dto.TeamId && ti.UserId == userId && ti.Status == InvitationStatus.Pending))
                throw new InvalidOperationException("Request already pending.");

            // Find team admin
            var admin = await _db.TeamMembers
                .Where(tm => tm.TeamId == dto.TeamId && tm.Role == TeamMemberRole.Admin)
                .Select(tm => tm.UserId)
                .FirstOrDefaultAsync();

            _db.TeamInvitations.Add(new TeamInvitation
            {
                TeamId = dto.TeamId,
                UserId = userId,
                InitiatedByUserId = admin,
                Type = InvitationType.JoinRequest
            });
            await _db.SaveChangesAsync();
        }

        public async Task RespondToInvitationAsync(int userId, RespondInvitationDto dto)
        {
            var inv = await _db.TeamInvitations.FindAsync(dto.InvitationId)
                ?? throw new KeyNotFoundException("Invitation not found.");

            if (inv.UserId != userId)
                throw new UnauthorizedAccessException("Not your invitation.");
            if (inv.Status != InvitationStatus.Pending)
                throw new InvalidOperationException("Invitation already responded to.");

            inv.Status = dto.Accept ? InvitationStatus.Accepted : InvitationStatus.Rejected;
            inv.RespondedAt = DateTime.UtcNow;

            if (dto.Accept)
                _db.TeamMembers.Add(new TeamMember { TeamId = inv.TeamId, UserId = userId, Role = TeamMemberRole.Developer });

            await _db.SaveChangesAsync();
        }

        public async Task RespondToJoinRequestAsync(int adminUserId, RespondInvitationDto dto)
        {
            var inv = await _db.TeamInvitations.FindAsync(dto.InvitationId)
                ?? throw new KeyNotFoundException("Request not found.");

            await EnsureAdminAsync(adminUserId, inv.TeamId);
            if (inv.Status != InvitationStatus.Pending)
                throw new InvalidOperationException("Request already responded to.");

            inv.Status = dto.Accept ? InvitationStatus.Accepted : InvitationStatus.Rejected;
            inv.RespondedAt = DateTime.UtcNow;

            if (dto.Accept)
                _db.TeamMembers.Add(new TeamMember { TeamId = inv.TeamId, UserId = inv.UserId, Role = TeamMemberRole.Developer });

            await _db.SaveChangesAsync();
        }

        public async Task DisbandTeamAsync(int adminUserId, int teamId)
        {
            await EnsureAdminAsync(adminUserId, teamId);
            var team = await _db.Teams.FindAsync(teamId)!;
            team!.IsActive = false;
            await _db.SaveChangesAsync();
        }

        private async Task EnsureAdminAsync(int userId, int teamId)
        {
            var member = await _db.TeamMembers
                .FirstOrDefaultAsync(tm => tm.TeamId == teamId && tm.UserId == userId && tm.Role == TeamMemberRole.Admin)
                ?? throw new UnauthorizedAccessException("Not a team admin.");
        }

        private static TeamDto MapTeam(Team t, int currentUserId)
        {
            var currentMember = t.Members.FirstOrDefault(m => m.UserId == currentUserId);
            return new TeamDto
            {
                Id = t.Id,
                Name = t.Name,
                Description = t.Description,
                CompanyId = t.CompanyId,
                CreatedByUserId = t.CreatedByUserId,
                CreatedByName = t.CreatedBy?.Name ?? "",
                CreatedAt = t.CreatedAt,
                IsActive = t.IsActive,
                CurrentUserRole = currentMember?.Role.ToString(),
                Members = t.Members.Select(m => new TeamMemberDto
                {
                    UserId = m.UserId,
                    Name = m.User?.Name ?? "",
                    Email = m.User?.Email ?? "",
                    Role = m.Role.ToString(),
                    JoinedAt = m.JoinedAt
                }).ToList()
            };
        }
    }
}
