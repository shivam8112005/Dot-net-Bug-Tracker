using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using BugTrackerApi.Data;
using BugTrackerApi.Models;
using BugTrackerApi.DTOs;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace BugTrackerApi.Services
{
    public interface IAuthService
    {
        Task<AuthResponseDto> SignupAsync(SignupDto dto);
        Task<AuthResponseDto> LoginAsync(LoginDto dto);
    }

    public class AuthService : IAuthService
    {
        private readonly AppDbContext _db;
        private readonly IConfiguration _config;

        public AuthService(AppDbContext db, IConfiguration config)
        {
            _db = db;
            _config = config;
        }

        public async Task<AuthResponseDto> SignupAsync(SignupDto dto)
        {
            if (await _db.Users.AnyAsync(u => u.Email == dto.Email))
                throw new InvalidOperationException("Email already registered.");

            // Resolve company
            Company? company = null;
            if (!string.IsNullOrWhiteSpace(dto.NewCompanyName))
            {
                var existing = await _db.Companies.FirstOrDefaultAsync(c => c.Name == dto.NewCompanyName);
                if (existing != null)
                    throw new InvalidOperationException("Company name already taken.");
                company = new Company { Name = dto.NewCompanyName };
                _db.Companies.Add(company);
                await _db.SaveChangesAsync();
            }
            else if (dto.CompanyId.HasValue)
            {
                company = await _db.Companies.FindAsync(dto.CompanyId) 
                    ?? throw new KeyNotFoundException("Company not found.");
            }
            else
            {
                throw new InvalidOperationException("Must provide company.");
            }

            var user = new User
            {
                Name = dto.Name,
                Email = dto.Email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                CompanyId = company.Id
            };
            _db.Users.Add(user);
            await _db.SaveChangesAsync();

            return BuildAuthResponse(user, company);
        }

        public async Task<AuthResponseDto> LoginAsync(LoginDto dto)
        {
            var user = await _db.Users.Include(u => u.Company)
                .FirstOrDefaultAsync(u => u.Email == dto.Email)
                ?? throw new UnauthorizedAccessException("Invalid credentials.");

            if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
                throw new UnauthorizedAccessException("Invalid credentials.");

            return BuildAuthResponse(user, user.Company);
        }

        private AuthResponseDto BuildAuthResponse(User user, Company company)
        {
            var token = GenerateToken(user);
            return new AuthResponseDto
            {
                Token = token,
                User = new UserDto
                {
                    Id = user.Id,
                    Name = user.Name,
                    Email = user.Email,
                    CompanyId = company.Id,
                    CompanyName = company.Name
                }
            };
        }

        private string GenerateToken(User user)
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
            var expiry = DateTime.UtcNow.AddHours(double.Parse(_config["Jwt:ExpiryInHours"]!));

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Name, user.Name),
                new Claim("companyId", user.CompanyId.ToString())
            };

            var token = new JwtSecurityToken(
                issuer: _config["Jwt:Issuer"],
                audience: _config["Jwt:Audience"],
                claims: claims,
                expires: expiry,
                signingCredentials: creds
            );
            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
