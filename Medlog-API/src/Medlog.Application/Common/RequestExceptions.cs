namespace Medlog.Application.Common;

/// <summary>The email or password is wrong. Never says which one, so nobody can test who has an account.</summary>
public sealed class InvalidCredentialsException() : Exception("Invalid email or password.");

/// <summary>The request makes sense but breaks a rule. The message is shown to the caller.</summary>
public sealed class InvalidRequestException(string message) : Exception(message);

/// <summary>The request clashes with something that already exists. The message is shown to the caller.</summary>
public sealed class ConflictException(string message) : Exception(message);

/// <summary>An optional outside service has no settings here, such as Supabase storage on a local setup.</summary>
public sealed class ServiceNotConfiguredException(string message) : Exception(message);
