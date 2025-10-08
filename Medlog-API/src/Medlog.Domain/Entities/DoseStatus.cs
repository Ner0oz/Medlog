// src/Medlog.Domain/Entities/DoseStatus.cs
using NpgsqlTypes;   // <-- مهم

namespace Medlog.Domain.Entities
{
    public enum DoseStatus
    {
        [PgName("pending")] Pending,
        [PgName("taken")]   Taken,
        [PgName("skipped")] Skipped,
        // الكود عندك يستخدم Missed، نخليها موجودة ونربطها بتسمية DB
        [PgName("missed")]  Missed
    }
}
