using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Entities;
using Supabase;
using Postgrest;

namespace Medlog.Infrastructure.Repositories
{
    public class VitalRepository : IVitalRepository
    {
        private readonly Client _client;

        public VitalRepository(Client client)
        {
            _client = client;
        }

        public async Task<Vital> AddAsync(Vital vital, CancellationToken ct = default)
        {
            var response = await _client.From<Vital>().Insert(vital, ct: ct);
            return response.Models.First(); // Supabase returns the inserted row
        }

        public async Task<Vital?> GetByIdAsync(Guid id, CancellationToken ct = default)
        {
            var response = await _client.From<Vital>()
                                        .Where(v => v.Id == id)
                                        .Single(ct: ct);
            return response;
        }

        public async Task<IEnumerable<Vital>> GetBySubjectAsync(Guid subjectId, CancellationToken ct = default)
        {
            var response = await _client.From<Vital>()
                                        .Where(v => v.SubjectId == subjectId)
                                        .Get(ct: ct);
            return response.Models;
        }
    }
}
