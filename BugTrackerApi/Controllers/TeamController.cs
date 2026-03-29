using BugTrackerApi.DTOs;
using BugTrackerApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BugTrackerApi.Controllers
{
    [ApiController]
    [Route("api/teams")]
    [Authorize]
    public class TeamController : ControllerBase
    {
        private readonly ITeamService _service;
        public TeamController(ITeamService service) => _service = service;

        private int GetUserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateTeamDto dto)
        {
            try { return Ok(await _service.CreateTeamAsync(GetUserId(), dto)); }
            catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        }

        [HttpGet("my")]
        public async Task<IActionResult> GetMyTeams()
        {
            return Ok(await _service.GetMyTeamsAsync(GetUserId()));
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetTeam(int id)
        {
            try { return Ok(await _service.GetTeamByIdAsync(id, GetUserId())); }
            catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        }

        [HttpGet("{id}/available-users")]
        public async Task<IActionResult> GetAvailableUsers(int id)
        {
            return Ok(await _service.GetCompanyUsersAsync(GetUserId(), id));
        }

        [HttpPost("invite")]
        public async Task<IActionResult> Invite([FromBody] InviteUserDto dto)
        {
            try
            {
                await _service.InviteUserAsync(GetUserId(), dto);
                return Ok(new { message = "Invitation sent." });
            }
            catch (UnauthorizedAccessException ex) { return Forbid(); }
            catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPost("join-request")]
        public async Task<IActionResult> JoinRequest([FromBody] JoinRequestDto dto)
        {
            try
            {
                await _service.JoinRequestAsync(GetUserId(), dto);
                return Ok(new { message = "Join request sent." });
            }
            catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPost("respond-invitation")]
        public async Task<IActionResult> RespondInvitation([FromBody] RespondInvitationDto dto)
        {
            try
            {
                await _service.RespondToInvitationAsync(GetUserId(), dto);
                return Ok(new { message = dto.Accept ? "Joined team." : "Invitation rejected." });
            }
            catch (UnauthorizedAccessException ex) { return Forbid(); }
            catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPost("respond-join-request")]
        public async Task<IActionResult> RespondJoinRequest([FromBody] RespondInvitationDto dto)
        {
            try
            {
                await _service.RespondToJoinRequestAsync(GetUserId(), dto);
                return Ok(new { message = dto.Accept ? "Member added." : "Request rejected." });
            }
            catch (UnauthorizedAccessException ex) { return Forbid(); }
            catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpDelete("{id}/disband")]
        public async Task<IActionResult> Disband(int id)
        {
            try
            {
                await _service.DisbandTeamAsync(GetUserId(), id);
                return Ok(new { message = "Team disbanded." });
            }
            catch (UnauthorizedAccessException) { return Forbid(); }
        }
    }
}
