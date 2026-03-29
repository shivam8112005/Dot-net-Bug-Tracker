using BugTrackerApi.Data;
using BugTrackerApi.DTOs;
using BugTrackerApi.Models;
using Microsoft.EntityFrameworkCore;

namespace BugTrackerApi.Services
{
    public interface IBugService
    {
        Task<BugDto> CreatePersonalBugAsync(int userId, CreateBugDto dto);
        Task<List<BugDto>> GetPersonalBugsAsync(int userId);
        Task<BugDto> UpdateBugAsync(int userId, int bugId, UpdateBugDto dto);
        Task DeleteBugAsync(int userId, int bugId);

        Task<BugDto> CreateTeamBugAsync(int adminUserId, int teamId, CreateBugDto dto);
        Task<List<BugDto>> GetTeamBugsAsync(int userId, int teamId);
        Task<BugDto> AssignBugAsync(int adminUserId, int bugId, AssignBugDto dto);
        Task<BugDto> MarkCompletedAsync(int userId, int bugId);
        Task<BugDto> ApproveCompletedAsync(int adminUserId, int bugId);
        Task<BugDto> CloseBugAsync(int adminUserId, int bugId);
    }

    public class BugService : IBugService
    {
        private readonly AppDbContext _db;
        public BugService(AppDbContext db) => _db = db;

        public async Task<BugDto> CreatePersonalBugAsync(int userId, CreateBugDto dto)
        {
            var bug = new Bug
            {
                Title = dto.Title,
                Description = dto.Description,
                Priority = Enum.Parse<BugPriority>(dto.Priority, true),
                Type = BugType.Personal,
                CreatedByUserId = userId,
                DueDate = dto.DueDate
            };
            _db.Bugs.Add(bug);
            await _db.SaveChangesAsync();
            return await GetBugDtoAsync(bug.Id);
        }

        public async Task<List<BugDto>> GetPersonalBugsAsync(int userId)
        {
            var bugs = await _db.Bugs
                .Include(b => b.CreatedBy)
                .Include(b => b.AssignedTo)
                .Where(b => b.Type == BugType.Personal && b.CreatedByUserId == userId)
                .OrderByDescending(b => b.CreatedAt)
                .ToListAsync();
            return bugs.Select(MapBug).ToList();
        }

        public async Task<BugDto> UpdateBugAsync(int userId, int bugId, UpdateBugDto dto)
        {
            var bug = await _db.Bugs.FindAsync(bugId) ?? throw new KeyNotFoundException();
            if (bug.CreatedByUserId != userId)
                throw new UnauthorizedAccessException("Not your bug.");

            if (dto.Title != null) bug.Title = dto.Title;
            if (dto.Description != null) bug.Description = dto.Description;
            if (dto.Priority != null) bug.Priority = Enum.Parse<BugPriority>(dto.Priority, true);
            if (dto.DueDate.HasValue) bug.DueDate = dto.DueDate;
            bug.UpdatedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync();
            return await GetBugDtoAsync(bugId);
        }

        public async Task DeleteBugAsync(int userId, int bugId)
        {
            var bug = await _db.Bugs.FindAsync(bugId) ?? throw new KeyNotFoundException();
            if (bug.CreatedByUserId != userId)
                throw new UnauthorizedAccessException("Not your bug.");
            _db.Bugs.Remove(bug);
            await _db.SaveChangesAsync();
        }

        public async Task<BugDto> CreateTeamBugAsync(int adminUserId, int teamId, CreateBugDto dto)
        {
            await EnsureAdminAsync(adminUserId, teamId);
            var bug = new Bug
            {
                Title = dto.Title,
                Description = dto.Description,
                Priority = Enum.Parse<BugPriority>(dto.Priority, true),
                Type = BugType.Team,
                CreatedByUserId = adminUserId,
                TeamId = teamId,
                DueDate = dto.DueDate
            };
            _db.Bugs.Add(bug);
            await _db.SaveChangesAsync();
            return await GetBugDtoAsync(bug.Id);
        }

        public async Task<List<BugDto>> GetTeamBugsAsync(int userId, int teamId)
        {
            await EnsureMemberAsync(userId, teamId);
            var bugs = await _db.Bugs
                .Include(b => b.CreatedBy)
                .Include(b => b.AssignedTo)
                .Include(b => b.Team)
                .Where(b => b.TeamId == teamId)
                .OrderByDescending(b => b.CreatedAt)
                .ToListAsync();
            return bugs.Select(MapBug).ToList();
        }

        public async Task<BugDto> AssignBugAsync(int adminUserId, int bugId, AssignBugDto dto)
        {
            var bug = await _db.Bugs.FindAsync(bugId) ?? throw new KeyNotFoundException();
            await EnsureAdminAsync(adminUserId, bug.TeamId ?? 0);

            bug.AssignedToUserId = dto.AssignedToUserId;
            bug.Status = BugStatus.InProgress;
            bug.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return await GetBugDtoAsync(bugId);
        }

        public async Task<BugDto> MarkCompletedAsync(int userId, int bugId)
        {
            var bug = await _db.Bugs.FindAsync(bugId) ?? throw new KeyNotFoundException();
            if (bug.AssignedToUserId != userId)
                throw new UnauthorizedAccessException("Bug not assigned to you.");
            bug.Status = BugStatus.CompletedRequest;
            bug.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return await GetBugDtoAsync(bugId);
        }

        public async Task<BugDto> ApproveCompletedAsync(int adminUserId, int bugId)
        {
            var bug = await _db.Bugs.FindAsync(bugId) ?? throw new KeyNotFoundException();
            await EnsureAdminAsync(adminUserId, bug.TeamId ?? 0);
            if (bug.Status != BugStatus.CompletedRequest)
                throw new InvalidOperationException("Bug is not pending approval.");
            bug.Status = BugStatus.ApprovedCompleted;
            bug.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return await GetBugDtoAsync(bugId);
        }

        public async Task<BugDto> CloseBugAsync(int adminUserId, int bugId)
        {
            var bug = await _db.Bugs.FindAsync(bugId) ?? throw new KeyNotFoundException();
            await EnsureAdminAsync(adminUserId, bug.TeamId ?? 0);
            bug.Status = BugStatus.Closed;
            bug.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return await GetBugDtoAsync(bugId);
        }

        private async Task EnsureAdminAsync(int userId, int teamId)
        {
            var isMember = await _db.TeamMembers
                .AnyAsync(tm => tm.TeamId == teamId && tm.UserId == userId && tm.Role == TeamMemberRole.Admin);
            if (!isMember) throw new UnauthorizedAccessException("Not a team admin.");
        }

        private async Task EnsureMemberAsync(int userId, int teamId)
        {
            var isMember = await _db.TeamMembers
                .AnyAsync(tm => tm.TeamId == teamId && tm.UserId == userId);
            if (!isMember) throw new UnauthorizedAccessException("Not a team member.");
        }

        private async Task<BugDto> GetBugDtoAsync(int bugId)
        {
            var bug = await _db.Bugs
                .Include(b => b.CreatedBy)
                .Include(b => b.AssignedTo)
                .Include(b => b.Team)
                .FirstAsync(b => b.Id == bugId);
            return MapBug(bug);
        }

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
