// Medlog.Infrastructure/Storage/SupabaseStorage.cs
using Microsoft.Extensions.Configuration;
using System.Net.Http.Headers;

namespace Medlog.Infrastructure.Storage;

public sealed class SupabaseStorage
{
    private readonly HttpClient _http;
    private readonly string _url;   // eg: https://<project-id>.supabase.co
    private readonly string _key;   // service_role (server-side)

    public SupabaseStorage(HttpClient http, IConfiguration cfg)
    {
        _http = http;
        _url = cfg["Supabase:Url"] ?? throw new Exception("Supabase:Url missing");
        _key = cfg["Supabase:ServiceKey"] ?? throw new Exception("Supabase:ServiceKey missing");
    }

public readonly record struct UploadUrlResult(string UploadUrl, string ObjectPath);


    // Generate a signed URL to upload an object via PUT
public Task<UploadUrlResult> CreateSignedUploadUrlAsync(
    string bucket,
    string objectPath,
    bool upsert,
    CancellationToken ct)
{
    var uploadUrl = $"{_url}/storage/v1/object/{bucket}/{Uri.EscapeDataString(objectPath)}";
    return Task.FromResult(new UploadUrlResult(uploadUrl, objectPath));
}


    // Create signed *view* URL for private bucket (exp in seconds)
    public async Task<string> CreateSignedViewUrlAsync(
        string bucket, string objectPath, int expiresInSeconds, CancellationToken ct)
    {
        using var req = new HttpRequestMessage(HttpMethod.Post,
            $"{_url}/storage/v1/object/sign/{bucket}/{Uri.EscapeDataString(objectPath)}?download=false");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _key);
        req.Content = new StringContent($@"{{""expiresIn"":{expiresInSeconds}}}");
        req.Content.Headers.ContentType = new MediaTypeHeaderValue("application/json");

        using var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
        var json = await res.Content.ReadAsStringAsync(ct);
        // response: { "signedUrl": "/.../some-signed-path" }
        var node = System.Text.Json.JsonDocument.Parse(json).RootElement;
        var relative = node.GetProperty("signedUrl").GetString()!;
        // Combine with base URL:
        return $"{_url}{relative}";
    }
}
