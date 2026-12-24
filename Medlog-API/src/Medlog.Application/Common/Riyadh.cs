namespace Medlog.Application.Common;

/// <summary>Riyadh is always three hours ahead of UTC, so its date changes at 21:00 UTC.</summary>
public static class Riyadh
{
    public const string TimeZone = "Asia/Riyadh";

    public static DateOnly Today => DateOnly.FromDateTime(DateTime.UtcNow.AddHours(3));
}
