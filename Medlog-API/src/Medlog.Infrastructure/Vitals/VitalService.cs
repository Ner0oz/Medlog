using Medlog.Domain.Abstractions.Services;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Medlog.Application.Vitals.DTOs; // This using is correct

namespace Medlog.Infrastructure.Vitals;

public sealed class VitalService
{
    private readonly MedlogDbContext _context;
    private readonly ICurrentUser _currentUser;

    public VitalService(MedlogDbContext context, ICurrentUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }
    
    public async Task<VitalDto> CreateVitalAsync(CreateVitalDto createDto, CancellationToken ct)
    {
        // --- FIX ---
        // Changed from _currentUser.Id to _currentUser.UserId
        var subjectId = _currentUser.UserId; 
        
        // This assumes the logged-in User's ID is the Subject ID
        // If this is wrong, we may need to change this logic later
        if (subjectId == Guid.Empty)
        {
            throw new UnauthorizedAccessException("User is not authenticated.");
        }

        var vital = new Vital
        {
            Id = Guid.NewGuid(),
            SubjectId = subjectId, // <-- Uses the UserId
            Type = createDto.Type,
            Value1 = createDto.Value1,
            Value2 = createDto.Value2,
            Value3 = createDto.Value3,
            Unit = createDto.Unit,
            RecordedAt = createDto.RecordedAt,
            CreatedAt = DateTime.UtcNow
        };

        _context.Vitals.Add(vital);
        await _context.SaveChangesAsync(ct); 

        return MapToDto(vital);
    }
    
    public async Task<bool> DeleteVitalAsync(Guid vitalId, CancellationToken ct)
    {
        // --- FIX ---
        var subjectId = _currentUser.UserId; // Changed from .Id
        var vital = await _context.Vitals
            .FirstOrDefaultAsync(v => v.Id == vitalId && v.SubjectId == subjectId, ct); 

        if (vital == null)
        {
            return false;
        }

        _context.Vitals.Remove(vital);
        await _context.SaveChangesAsync(ct); 
        return true;
    }
    
    public async Task<IEnumerable<VitalDto>> GetMyVitalsAsync(CancellationToken ct)
    {
        // --- FIX ---
        var subjectId = _currentUser.UserId; // Changed from .Id
        if (subjectId == Guid.Empty)
        {
            throw new UnauthorizedAccessException("User is not authenticated.");
        }

        return await _context.Vitals
            .AsNoTracking()
            .Where(v => v.SubjectId == subjectId)
            .OrderByDescending(v => v.RecordedAt) // Added sorting
            .Select(v => MapToDto(v))
            .ToListAsync(ct); 
    }

    
    public async Task<VitalDto?> GetVitalByIdAsync(Guid vitalId, CancellationToken ct)
    {
        // --- FIX ---
        var subjectId = _currentUser.UserId; // Changed from .Id
        var vital = await _context.Vitals
            .AsNoTracking()
            .FirstOrDefaultAsync(v => v.Id == vitalId && v.SubjectId == subjectId, ct);

        return vital == null ? null : MapToDto(vital);
    }
    
    private static VitalDto MapToDto(Vital vital)
    {
        return new VitalDto(
            vital.Id,
            vital.SubjectId,
            vital.Type,
            vital.Value1,
            vital.Value2,
            vital.Value3,
            vital.Unit,
            vital.RecordedAt,
            vital.CreatedAt
        );
    }
}

