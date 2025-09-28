// Medlog.Infrastructure/Persistence/RlsConnectionInterceptor.cs
using System.Data.Common;
using System.Threading;
using System.Threading.Tasks;
using Medlog.Domain.Abstractions.Services;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Npgsql;

namespace Medlog.Infrastructure.Persistence;

public sealed class RlsConnectionInterceptor : DbConnectionInterceptor
{
    private readonly ICurrentUser _current;
    public RlsConnectionInterceptor(ICurrentUser current) => _current = current;

    public override async Task ConnectionOpenedAsync(
        DbConnection connection,
        ConnectionEndEventData eventData,
        CancellationToken cancellationToken = default)
    {
        if (connection is NpgsqlConnection npg)
        {
            // If unauthenticated, write empty => current_user_id() returns NULL
            var uid = _current.IsAuthenticated ? _current.UserId.ToString() : string.Empty;

            await using var cmd = new NpgsqlCommand(
                "select set_config('request.jwt.claim.sub', @uid, true);", npg);
            cmd.Parameters.AddWithValue("uid", uid);
            await cmd.ExecuteNonQueryAsync(cancellationToken);
        }

        await base.ConnectionOpenedAsync(connection, eventData, cancellationToken);
    }
}
