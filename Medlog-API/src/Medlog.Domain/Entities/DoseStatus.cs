// src/Medlog.Domain/Entities/DoseStatus.cs
namespace Medlog.Domain.Entities;

public enum DoseStatus
{
    Pending,
    Taken,
    Missed,
    Skipped
}
