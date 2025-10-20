using System.Data;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Entities;                  // to construct the domain entity
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Medlog.Infrastructure.Repositories;

public sealed class SubjectMetricsRepository : ISubjectMetricsRepository
{
    private readonly string _connString;

    public SubjectMetricsRepository(MedlogDbContext db)
    {
        _connString = db.Database.GetConnectionString()
            ?? throw new Exception("No DB connection string configured.");
    }

    public async Task<SubjectMetrics?> GetAsync(Guid subjectId, CancellationToken ct)
    {
        await using var conn = new NpgsqlConnection(_connString);
        await conn.OpenAsync(ct);

        await using var cmd = new NpgsqlCommand("""
            select subject_id, height_cm, weight_kg, updated_at
            from public.subject_metrics
            where subject_id = @sid
            limit 1
        """, conn);
        cmd.Parameters.AddWithValue("sid", subjectId);

        await using var rd = await cmd.ExecuteReaderAsync(ct);
        if (!await rd.ReadAsync(ct)) return null;

        return new SubjectMetrics
        {
            SubjectId = rd.GetGuid(0),
            HeightCm  = rd.IsDBNull(1) ? (decimal?)null : rd.GetDecimal(1),
            WeightKg  = rd.IsDBNull(2) ? (decimal?)null : rd.GetDecimal(2),
            // If your domain uses DateTime? instead of DateTimeOffset?, change the read accordingly:
            UpdatedAt = rd.IsDBNull(3) ? default : rd.GetFieldValue<DateTimeOffset>(3)
        };
    }

    public async Task UpsertAsync(Guid subjectId, decimal? heightCm, decimal? weightKg, CancellationToken ct)
    {
        await using var conn = new NpgsqlConnection(_connString);
        await conn.OpenAsync(ct);

        // Upsert while preserving existing value when a parameter is null
        await using var cmd = new NpgsqlCommand("""
            insert into public.subject_metrics (subject_id, height_cm, weight_kg, updated_at)
            values (
                @sid,
                coalesce(@h, (select sm.height_cm  from public.subject_metrics sm where sm.subject_id = @sid)),
                coalesce(@w, (select sm.weight_kg from public.subject_metrics sm where sm.subject_id = @sid)),
                now()
            )
            on conflict (subject_id) do update
            set height_cm  = coalesce(excluded.height_cm,  public.subject_metrics.height_cm),
                weight_kg  = coalesce(excluded.weight_kg,  public.subject_metrics.weight_kg),
                updated_at = now()
        """, conn);

        cmd.Parameters.AddWithValue("sid", subjectId);
        cmd.Parameters.Add(new NpgsqlParameter("h", heightCm is null ? (object)DBNull.Value : heightCm));
        cmd.Parameters.Add(new NpgsqlParameter("w", weightKg is null ? (object)DBNull.Value : weightKg));

        await cmd.ExecuteNonQueryAsync(ct);
    }
}
