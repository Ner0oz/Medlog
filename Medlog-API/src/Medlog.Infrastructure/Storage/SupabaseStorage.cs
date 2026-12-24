// Medlog.Infrastructure/Storage/SupabaseStorage.cs
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Medlog.Application.Common;
using Microsoft.Extensions.Configuration;

namespace Medlog.Infrastructure.Storage;

public sealed class SupabaseStorage
{
    private readonly IConfiguration _cfg;
    private readonly HttpClient _http;

    // Read on use, so everything except pictures works without Supabase.
    private string _url => Setting("Supabase:Url");
    private string _serviceKey => Setting("Supabase:ServiceKey");

    private string Setting(string name) =>
        _cfg[name] is { Length: > 0 } value
            ? value
            : throw new ServiceNotConfiguredException("Picture storage is not set up on this server.");

    public SupabaseStorage(IConfiguration cfg, HttpClient http)
    {
        _cfg = cfg;
        _http = http;
    }

    public async Task UploadAsync(
        string bucket,
        string objectPath,
        Stream data,
        string contentType,
        bool upsert,
        CancellationToken ct)
    {
        // PUT https://<supabase-url>/storage/v1/object/<bucket>/<objectPath>
        var endpoint = $"{_url}/storage/v1/object/{bucket}/{Uri.EscapeDataString(objectPath)}";

        using var req = new HttpRequestMessage(HttpMethod.Put, endpoint)
        {
            Content = new StreamContent(data)
        };
        req.Content.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue(contentType);
        req.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", _serviceKey);
        if (upsert) req.Headers.TryAddWithoutValidation("x-upsert", "true");

        using var res = await _http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, ct);
        if (!res.IsSuccessStatusCode)
        {
            var body = await res.Content.ReadAsStringAsync(ct);
            throw new InvalidOperationException($"Supabase upload failed: {(int)res.StatusCode} {res.ReasonPhrase} {body}");
        }
    }

public async Task<string> CreateSignedViewUrlAsync(
    string bucket,
    string objectPath,
    int expiresInSeconds,
    CancellationToken ct)
{
    // Encode each segment so slashes stay as path separators
    static string EncodePath(string p)
        => string.Join("/", p.Split('/', StringSplitOptions.RemoveEmptyEntries)
                             .Select(Uri.EscapeDataString));

    var encodedPath = EncodePath(objectPath);
    var endpoint = $"{_url}/storage/v1/object/sign/{bucket}/{encodedPath}";

    var payload = new { expiresIn = expiresInSeconds };

    using var req = new HttpRequestMessage(HttpMethod.Post, endpoint)
    {
        Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
    };
    req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _serviceKey);

    using var resp = await _http.SendAsync(req, ct);
    var raw = await resp.Content.ReadAsStringAsync(ct);

    if (!resp.IsSuccessStatusCode)
    {
        // Surface storage error message from Supabase
        throw new InvalidOperationException(
            $"Sign request failed ({(int)resp.StatusCode}): {raw}");
    }

    // The response may be:
    // - { "signedUrl": "/object/sign/avatars/...?...token=..." }
    // - { "signedURL": "/object/sign/avatars/...?...token=..." } (legacy casing)
    // - "<relative-or-absolute-url>" (string body)
    // - { "message": "...error..." } (edge cases)
    string? signedPart = null;

    try
    {
        using var doc = JsonDocument.Parse(raw);

        if (doc.RootElement.ValueKind == JsonValueKind.Object)
        {
            if (doc.RootElement.TryGetProperty("signedUrl", out var su) &&
                su.ValueKind == JsonValueKind.String)
                signedPart = su.GetString();

            else if (doc.RootElement.TryGetProperty("signedURL", out var su2) &&
                     su2.ValueKind == JsonValueKind.String)
                signedPart = su2.GetString();

            else if (doc.RootElement.TryGetProperty("url", out var su3) &&
                     su3.ValueKind == JsonValueKind.String)
                signedPart = su3.GetString();

            else if (doc.RootElement.TryGetProperty("message", out var msg))
                throw new InvalidOperationException($"Sign response error: {msg.GetString()}");
        }
        else if (doc.RootElement.ValueKind == JsonValueKind.String)
        {
            signedPart = doc.RootElement.GetString();
        }
    }
    catch (JsonException)
    {
        // Body wasn’t JSON, maybe it’s a plain string URL already
        if (raw.StartsWith("http", StringComparison.OrdinalIgnoreCase) ||
            raw.StartsWith("/object/sign/", StringComparison.OrdinalIgnoreCase))
        {
            signedPart = raw.Trim();
        }
    }

    if (string.IsNullOrWhiteSpace(signedPart))
    {
        // Help yourself with a log line in server console
        Console.WriteLine($"[SupabaseStorage] Unexpected sign response: {raw}");
        throw new KeyNotFoundException("signed URL not found in Supabase response.");
    }

    // If Supabase returned a relative path, prefix it; if absolute, return as-is
    if (signedPart.StartsWith("http", StringComparison.OrdinalIgnoreCase))
        return signedPart;

    // expected form: /object/sign/avatars/...?...token=...
    return $"{_url}/storage/v1{(signedPart.StartsWith("/") ? "" : "/")}{signedPart}";
}

    // Kept for compatibility with your controller call site – return an object with properties 
    // UploadUrl and ObjectPath (deconstruction-safe if you want to use `var res = ...; var uploadUrl = res.UploadUrl;`).
    public Task<UploadUrlResult> CreateSignedUploadUrlAsync(string bucket, string objectPath, bool upsert, CancellationToken ct)
    {
        // We return our API proxy URL; client will PUT here.
        var uploadUrl = $"/api/v1/avatars/upload?subjectId={Uri.EscapeDataString(objectPath.Split('/')[0])}&path={Uri.EscapeDataString(objectPath)}";
        // NOTE: in controller we used Url.ActionLink to return absolute URL. If you prefer, you can ignore this method
        // and keep the controller-generated URL. We'll still return a consistent result type.
        return Task.FromResult(new UploadUrlResult(uploadUrl, objectPath));
    }

    public readonly record struct UploadUrlResult(string UploadUrl, string ObjectPath);

    public async Task DeleteAsync(
    string bucket,
    string objectPath,
    CancellationToken ct)
{
    // Encode each path segment so slashes stay as separators
    static string EncodePath(string p)
        => string.Join("/", p.Split('/', StringSplitOptions.RemoveEmptyEntries)
                             .Select(Uri.EscapeDataString));

    var encodedPath = EncodePath(objectPath);
    var endpoint = $"{_url}/storage/v1/object/{bucket}/{encodedPath}";

    using var req = new HttpRequestMessage(HttpMethod.Delete, endpoint);
    req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _serviceKey);

    using var res = await _http.SendAsync(req, ct);
    if (!res.IsSuccessStatusCode)
    {
        var body = await res.Content.ReadAsStringAsync(ct);
        throw new InvalidOperationException(
            $"Supabase delete failed: {(int)res.StatusCode} {res.ReasonPhrase} {body}");
    }
}
}
