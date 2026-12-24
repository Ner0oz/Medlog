namespace Medlog.Application.Clinic;

public sealed record ClinicReading(DateTime RecordedAt, decimal? Value1, decimal? Value2, decimal? Value3, string? Unit);

public sealed record ClinicMedication(
    string Name, string Dosage, string? Instructions, IReadOnlyList<string> Times,
    DateOnly? StartDate, DateOnly? EndDate, string? PrescribedBy);

/// <summary>What a doctor sees during a visit. Readings are newest first.</summary>
public sealed record ClinicRecord(
    string Name, DateOnly? DateOfBirth, decimal? HeightCm, decimal? WeightKg, bool HasDiabetes, bool HasHighBp,
    IReadOnlyList<ClinicMedication> Medications,
    IReadOnlyList<ClinicReading> BloodPressure,
    IReadOnlyList<ClinicReading> BloodSugar);

/// <param name="Times">Riyadh times, such as "08:00".</param>
/// <param name="Days">Length of the course. Leave out for ongoing treatment.</param>
/// <param name="AcceptWarnings">Set after the doctor has seen the warnings.</param>
public sealed record PrescribeRequest(
    string Name, string Dosage, string? Instructions, IReadOnlyList<string> Times, int? Days, bool AcceptWarnings = false);

public sealed record InteractionWarning(string With, string Severity, string? Summary);

/// <param name="NotChecked">Medicines missing from the interaction data, so nothing is known about them.</param>
public sealed record PrescribeResult(
    bool Saved, IReadOnlyList<InteractionWarning> Warnings, IReadOnlyList<string> NotChecked, int Doses);
