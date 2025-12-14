using System.Text.Json.Serialization;

namespace Medlog.Domain.Enums;

// This tells the JSON serializer to save these as strings (e.g., "BloodPressure")
// instead of numbers (e.g., 0) in your API responses.
[JsonConverter(typeof(JsonStringEnumConverter))]
public enum VitalType
{
    // We are only defining the types you have confirmed.
    
    /// <summary>
    /// For Blood Pressure readings (SYS, DIA, Pulse)
    /// </summary>
    BloodPressure,

    /// <summary>
    /// For Blood Sugar readings (mg/dL)
    /// </summary>
    BloodSugar
    
}

