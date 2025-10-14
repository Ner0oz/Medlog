// Medlog.Infrastructure/Storage/SupabaseStorage.cs
using System.Net.Http.Headers;
using Microsoft.Extensions.Configuration;

namespace Medlog.Infrastructure.Storage;

public sealed class SupabaseStorage
{
    private readonly string _url;
    private readonly string _serviceKey;
    private readonly HttpClient _http;

    public SupabaseStorage(IConfiguration cfg, HttpClient http)
    {
        _url = cfg["Supabase:Url"] ?? throw new Exception("Supabase:Url missing");
        _serviceKey = cfg["Supabase:ServiceKey"] ?? throw new Exception("Supabase:ServiceKey missing");
        _http = http;
    }

    public async Task UploadAsync(string bucket, string objectPath, Stream content, string contentType, bool upsert, CancellationToken ct)
    {
        using var req = new HttpRequestMessage(
            HttpMethod.Post,
            $"{_url}/storage/v1/object/{bucket}/{Uri.EscapeDataString(objectPath)}");

        req.Headers.Add("apikey", _serviceKey);
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _serviceKey);
        if (upsert) req.Headers.Add("x-upsert", "true");

        req.Content = new StreamContent(content);
        req.Content.Headers.ContentType = new MediaTypeHeaderValue(contentType);

        using var res = await _http.SendAsync(req, ct);
        if (!res.IsSuccessStatusCode)
        {
            var body = await res.Content.ReadAsStringAsync(ct);
            throw new InvalidOperationException($"Supabase upload failed: {(int)res.StatusCode} {res.ReasonPhrase} - {body}");
        }
    }

    public Task<string> CreateSignedViewUrlAsync(string bucket, string objectPath, int expiresInSeconds, CancellationToken ct)
    {
        // For private buckets, generate via signed-URL RPC or expose via service. If you already
        // have this implemented elsewhere, keep that. Minimal placeholder returning a public-style URL:
        // Prefer: call Supabase signed-url endpoint if you wired the GoTrue/Storage admin client.
        var url = $"{_url}/storage/v1/object/{bucket}/{Uri.EscapeDataString(objectPath)}";
        return Task.FromResult(url);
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
}
