using BugTrackerApi.DTOs;
using BugTrackerApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BugTrackerApi.Controllers
{
    [ApiController]
    [Route("api/bugs")]
    [Authorize]
    public class BugController : ControllerBase
    {
        private readonly IBugService _service;
        public BugController(IBugService service) => _service = service;

        private int GetUserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        // --- Personal Bugs ---

        [HttpPost("personal")]
        public async Task<IActionResult> CreatePersonal([FromBody] CreateBugDto dto)
        {
            try { return Ok(await _service.CreatePersonalBugAsync(GetUserId(), dto)); }
            catch (Exception ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpGet("personal")]
        public async Task<IActionResult> GetPersonal()
        {
            return Ok(await _service.GetPersonalBugsAsync(GetUserId()));
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateBug(int id, [FromBody] UpdateBugDto dto)
        {
            try { return Ok(await _service.UpdateBugAsync(GetUserId(), id, dto)); }
            catch (UnauthorizedAccessException) { return Forbid(); }
            catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteBug(int id)
        {
            try
            {
                await _service.DeleteBugAsync(GetUserId(), id);
                return Ok(new { message = "Bug deleted." });
            }
            catch (UnauthorizedAccessException) { return Forbid(); }
            catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        }

        // --- Team Bugs ---

        [HttpPost("team/{teamId}")]
        public async Task<IActionResult> CreateTeamBug(int teamId, [FromBody] CreateBugDto dto)
        {
            try { return Ok(await _service.CreateTeamBugAsync(GetUserId(), teamId, dto)); }
            catch (UnauthorizedAccessException) { return Forbid(); }
            catch (Exception ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpGet("team/{teamId}")]
        public async Task<IActionResult> GetTeamBugs(int teamId)
        {
            try { return Ok(await _service.GetTeamBugsAsync(GetUserId(), teamId)); }
            catch (UnauthorizedAccessException) { return Forbid(); }
        }

        [HttpPut("{id}/assign")]
        public async Task<IActionResult> Assign(int id, [FromBody] AssignBugDto dto)
        {
            try { return Ok(await _service.AssignBugAsync(GetUserId(), id, dto)); }
            catch (UnauthorizedAccessException) { return Forbid(); }
            catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        }

        [HttpPut("{id}/complete")]
        public async Task<IActionResult> MarkComplete(int id)
        {
            try { return Ok(await _service.MarkCompletedAsync(GetUserId(), id)); }
            catch (UnauthorizedAccessException) { return Forbid(); }
            catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        }

        [HttpPut("{id}/approve")]
        public async Task<IActionResult> Approve(int id)
        {
            try { return Ok(await _service.ApproveCompletedAsync(GetUserId(), id)); }
            catch (UnauthorizedAccessException) { return Forbid(); }
            catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
        }

        [HttpPut("{id}/close")]
        public async Task<IActionResult> Close(int id)
        {
            try { return Ok(await _service.CloseBugAsync(GetUserId(), id)); }
            catch (UnauthorizedAccessException) { return Forbid(); }
        }
    }
}
