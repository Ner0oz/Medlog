using Medlog.Domain.Abstractions.Services;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Medlog.Application.Vitals.DTOs;

namespace Medlog.Infrastructure.Vitals;

public sealed class VitalService
{
    private readonly MedlogDbContext _context;
    private readonly ICurrentUser _currentUser;
    // Add this service to look up the real Subject ID
    private readonly ISubjectReadService _subjects; 

    public VitalService(
        MedlogDbContext context, 
        ICurrentUser currentUser,
        ISubjectReadService subjects) // Inject it here
    {
        _context = context;
        _currentUser = currentUser;
        _subjects = subjects;
    }
    
    public async Task<VitalDto> CreateVitalAsync(CreateVitalDto createDto, CancellationToken ct)
    {
        // 1. Get the User ID from the token
        var userId = _currentUser.UserId;
        if (userId == Guid.Empty)
        {
            throw new UnauthorizedAccessException("User is not authenticated.");
        }

        // 2. --- FIX --- Look up the real Subject ID for this user
        var subjectId = await _subjects.GetSelfSubjectIdAsync(userId, ct);
        
        if (subjectId == Guid.Empty)
        {
             // This happens if the user exists but the 'Subject' row wasn't created.
             // For now, we throw an error, or you could auto-create it.
             throw new InvalidOperationException("No subject found for this user.");
        }

        var vital = new Vital
        {
            Id = Guid.NewGuid(),
            SubjectId = subjectId, // Use the REAL subject ID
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
    
    // ... (Keep the rest of the methods the same, but update GetMyVitalsAsync similarly) ...

    public async Task<bool> DeleteVitalAsync(Guid vitalId, CancellationToken ct)
    {
        var userId = _currentUser.UserId;
        var subjectId = await _subjects.GetSelfSubjectIdAsync(userId, ct); // Fix lookup

        var vital = await _context.Vitals
            .FirstOrDefaultAsync(v => v.Id == vitalId && v.SubjectId == subjectId, ct); 

        if (vital == null) return false;

        _context.Vitals.Remove(vital);
        await _context.SaveChangesAsync(ct); 
        return true;
    }
    
    public async Task<IEnumerable<VitalDto>> GetMyVitalsAsync(CancellationToken ct)
    {
        var userId = _currentUser.UserId;
        if (userId == Guid.Empty) throw new UnauthorizedAccessException("User is not authenticated.");

        var subjectId = await _subjects.GetSelfSubjectIdAsync(userId, ct); // Fix lookup

        return await _context.Vitals
            .AsNoTracking()
            .Where(v => v.SubjectId == subjectId)
            .OrderByDescending(v => v.RecordedAt)
            .Select(v => MapToDto(v))
            .ToListAsync(ct); 
    }

    public async Task<VitalDto?> GetVitalByIdAsync(Guid vitalId, CancellationToken ct)
    {
        var userId = _currentUser.UserId;
        var subjectId = await _subjects.GetSelfSubjectIdAsync(userId, ct); // Fix lookup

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