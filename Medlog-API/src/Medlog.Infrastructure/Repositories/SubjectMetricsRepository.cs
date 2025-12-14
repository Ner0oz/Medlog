using System.Data;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Entities;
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

        // Updated query to fetch new columns: has_diabetes, has_high_bp
        await using var cmd = new NpgsqlCommand("""
            select subject_id, height_cm, weight_kg, updated_at, has_diabetes, has_high_bp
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
            UpdatedAt = rd.IsDBNull(3) ? default : rd.GetFieldValue<DateTimeOffset>(3),
            // Handle new columns safely (checking for column existence or nulls)
            HasDiabetes = !rd.IsDBNull(4) && rd.GetBoolean(4),
            HasHighBp = !rd.IsDBNull(5) && rd.GetBoolean(5)
        };
    }

    // --- NEW METHOD IMPLEMENTATION ---
    public async Task AddAsync(SubjectMetrics metrics, CancellationToken ct)
    {
        await using var conn = new NpgsqlConnection(_connString);
        await conn.OpenAsync(ct);

        await using var cmd = new NpgsqlCommand("""
            INSERT INTO public.subject_metrics 
            (subject_id, height_cm, weight_kg, has_diabetes, has_high_bp, updated_at)
            VALUES 
            (@sid, @h, @w, @hd, @hbp, @ua)
        """, conn);

        cmd.Parameters.AddWithValue("sid", metrics.SubjectId);
        cmd.Parameters.Add(new NpgsqlParameter("h", metrics.HeightCm ?? (object)DBNull.Value));
        cmd.Parameters.Add(new NpgsqlParameter("w", metrics.WeightKg ?? (object)DBNull.Value));
        cmd.Parameters.AddWithValue("hd", metrics.HasDiabetes);
        cmd.Parameters.AddWithValue("hbp", metrics.HasHighBp);
        cmd.Parameters.AddWithValue("ua", metrics.UpdatedAt);

        await cmd.ExecuteNonQueryAsync(ct);
    }

    // --- NEW METHOD IMPLEMENTATION ---
    public async Task UpdateAsync(SubjectMetrics metrics, CancellationToken ct)
    {
        await using var conn = new NpgsqlConnection(_connString);
        await conn.OpenAsync(ct);

        await using var cmd = new NpgsqlCommand("""
            UPDATE public.subject_metrics
            SET height_cm = @h,
                weight_kg = @w,
                has_diabetes = @hd,
                has_high_bp = @hbp,
                updated_at = @ua
            WHERE subject_id = @sid
        """, conn);

        cmd.Parameters.AddWithValue("sid", metrics.SubjectId);
        cmd.Parameters.Add(new NpgsqlParameter("h", metrics.HeightCm ?? (object)DBNull.Value));
        cmd.Parameters.Add(new NpgsqlParameter("w", metrics.WeightKg ?? (object)DBNull.Value));
        cmd.Parameters.AddWithValue("hd", metrics.HasDiabetes);
        cmd.Parameters.AddWithValue("hbp", metrics.HasHighBp);
        cmd.Parameters.AddWithValue("ua", metrics.UpdatedAt);

        await cmd.ExecuteNonQueryAsync(ct);
    }

    public async Task UpsertAsync(Guid subjectId, decimal? heightCm, decimal? weightKg, CancellationToken ct)
    {
        await using var conn = new NpgsqlConnection(_connString);
        await conn.OpenAsync(ct);

        // NOTE: This old method doesn't touch the new columns (diabetes/bp)
        // It preserves them if they exist, which is safer behavior for legacy calls.
        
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