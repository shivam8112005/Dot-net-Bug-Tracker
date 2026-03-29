using BugTrackerApi.Data;
using BugTrackerApi.DTOs;
using Microsoft.EntityFrameworkCore;

namespace BugTrackerApi.Services
{
    public interface ICompanyService
    {
        Task<List<CompanyDto>> GetAllAsync();
        Task<CompanyDto> CreateAsync(CreateCompanyDto dto);
    }

    public class CompanyService : ICompanyService
    {
        private readonly AppDbContext _db;

        public CompanyService(AppDbContext db) => _db = db;

        public async Task<List<CompanyDto>> GetAllAsync()
        {
            return await _db.Companies
                .OrderBy(c => c.Name)
                .Select(c => new CompanyDto { Id = c.Id, Name = c.Name, Description = c.Description })
                .ToListAsync();
        }

        public async Task<CompanyDto> CreateAsync(CreateCompanyDto dto)
        {
            if (await _db.Companies.AnyAsync(c => c.Name == dto.Name))
                throw new InvalidOperationException("Company name already exists.");

            var company = new Models.Company
            {
                Name = dto.Name,
                Description = dto.Description
            };
            _db.Companies.Add(company);
            await _db.SaveChangesAsync();

            return new CompanyDto { Id = company.Id, Name = company.Name, Description = company.Description };
        }
    }
}
