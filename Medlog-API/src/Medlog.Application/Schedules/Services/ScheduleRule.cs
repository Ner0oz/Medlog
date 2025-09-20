using System.Text.Json.Nodes;

namespace Medlog.Application.Schedules.Services;

public static class ScheduleRule
{
    public static IEnumerable<DateTimeOffset> GenerateOccurrences(
        JsonNode rule, string tz, DateOnly fromDate, DateOnly toDateInclusive)
    {
        var freq  = rule?["freq"]?.GetValue<string>()?.ToLowerInvariant();
        var times = rule?["times"]?.AsArray()?.Select(t => TimeOnly.Parse(t!.GetValue<string>())).ToArray()
                   ?? Array.Empty<TimeOnly>();

        if (freq == "daily")
        {
            for (var d = fromDate; d <= toDateInclusive; d = d.AddDays(1))
                foreach (var t in times) yield return ToZoned(tz, d, t);
        }
        else if (freq == "weekly")
        {
            var byDay = rule?["byDay"]?.AsArray()?.Select(x => x!.GetValue<string>()).ToHashSet(StringComparer.OrdinalIgnoreCase)
                      ?? new HashSet<string>();
            for (var d = fromDate; d <= toDateInclusive; d = d.AddDays(1))
            {
                var dow = d.DayOfWeek switch
                {
                    DayOfWeek.Monday => "MO", DayOfWeek.Tuesday => "TU", DayOfWeek.Wednesday => "WE",
                    DayOfWeek.Thursday => "TH", DayOfWeek.Friday => "FR", DayOfWeek.Saturday => "SA",
                    _ => "SU"
                };
                if (!byDay.Contains(dow)) continue;
                foreach (var t in times) yield return ToZoned(tz, d, t);
            }
        }
    }

    private static DateTimeOffset ToZoned(string tz, DateOnly d, TimeOnly t)
    {
        var zone = TimeZoneInfo.FindSystemTimeZoneById(tz);
        var local = new DateTime(d.Year, d.Month, d.Day, t.Hour, t.Minute, 0, DateTimeKind.Unspecified);
        var offset = new DateTimeOffset(local, zone.GetUtcOffset(local));
        return offset;
    }
}
