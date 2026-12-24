using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Storage;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1/avatars")]
[Authorize]
public sealed class AvatarsController : ControllerBase
{
    private const string Bucket = "avatars";

    private readonly SupabaseStorage _storage;
    private readonly ICurrentUser _current;
    private readonly ISubjectAccessService _access;
    private readonly ISubjectReadRepository _subjects;
    private readonly IUserProfileRepository _profiles;

    public AvatarsController(
        SupabaseStorage storage,
        ICurrentUser current,
        ISubjectAccessService access,
        ISubjectReadRepository subjects,
        IUserProfileRepository profiles)
    {
        _storage = storage;
        _current = current;
        _access = access;
        _subjects = subjects;
        _profiles = profiles;
    }

    // Each person's pictures live in a folder named after their id. Without this check, anyone could
    // overwrite or open another person's picture by sending its path.
    private static bool BelongsTo(Guid subjectId, string path)
    {
        var parts = path.Split('/');
        return parts.Length == 2
            && string.Equals(parts[0], subjectId.ToString(), StringComparison.OrdinalIgnoreCase)
            && parts[1].Length > 0
            && parts[1] != "." && parts[1] != "..";
    }

    // ---------- DTOs ----------
    public sealed class CreateUploadUrlRequest
    {
        public Guid SubjectId { get; set; }
        public string FileName { get; set; } = "avatar.jpg";
    }
    public sealed class SetAvatarPathRequest
    {
        public string Path { get; set; } = default!;
    }

    // STEP 1: client asks for an upload URL (we return our own proxy URL)
[HttpPost("upload-url")]
public async Task<IActionResult> CreateUploadUrl([FromBody] CreateUploadUrlRequest body, CancellationToken ct)
{
    if (body is null) return BadRequest();
    if (!await _access.CanEditAsync(body.SubjectId, _current.UserId, ct))
        return Forbid();

    var safeName = Path.GetFileName(string.IsNullOrWhiteSpace(body.FileName) ? "avatar.jpg" : body.FileName);
    var objectPath = $"{body.SubjectId}/{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}_{safeName}";

    // IMPORTANT: return a relative path WITHOUT /api/v1
// inside CreateUploadUrl
var uploadPathRel = Url.Action(
    action: nameof(UploadProxy),
    controller: "Avatars",
    values: new { subjectId = body.SubjectId, path = objectPath }
);

var absolute = $"{Request.Scheme}://{Request.Host}{uploadPathRel}";
return Ok(new { uploadUrl = absolute, path = objectPath });

}


    // STEP 1.5: the proxy endpoint the client PUTs the file to
    // PUT /api/v1/avatars/upload?subjectId=...&path=...
// AvatarsController.cs

[HttpPut("upload")]
[DisableRequestSizeLimit]                              // allow large bodies
[RequestFormLimits(MultipartBodyLengthLimit = long.MaxValue)]
public async Task<IActionResult> UploadProxy(
    [FromQuery] Guid subjectId,
    [FromQuery] string path,
    CancellationToken ct)
{
    // 1) authorize
    if (!await _access.CanEditAsync(subjectId, _current.UserId, ct))
        return Forbid();

    if (string.IsNullOrWhiteSpace(path))
        return BadRequest(new { error = "path is required" });
    if (!BelongsTo(subjectId, path))
        return BadRequest(new { error = "path does not belong to this person" });

    // 2) read the entire body into a seekable stream
    await using var ms = new MemoryStream();
    await Request.Body.CopyToAsync(ms, ct);
    ms.Position = 0;

    // 3) content type (fallback if RN/Expo omits it)
    var contentType = Request.ContentType ?? "application/octet-stream";

    // 4) upload to Supabase (note parameter order!)
    await _storage.UploadAsync(
        bucket: Bucket,
        objectPath: path,
        data: ms,
        contentType: contentType,
        upsert: true,
        ct: ct
    );

    return NoContent();
}

[HttpDelete("{subjectId:guid}")]
public async Task<IActionResult> Clear(Guid subjectId, CancellationToken ct)
{
    if (!await _access.CanEditAsync(subjectId, _current.UserId, ct))
        return Forbid();

    var ownerUserId = await _subjects.GetOwnerUserIdAsync(subjectId, ct);
    if (ownerUserId is null)
        return NotFound(new { error = "Subject not found" });

    // read current stored path (may be null/empty)
    var currentPath = await _subjects.GetAvatarPathBySubjectIdAsync(subjectId, ct);

    // Clear DB value first (your repository should accept null to clear)
    await _profiles.UpsertAvatarUrlAsync(ownerUserId.Value, null, ct);

    // try to delete the blob (non-fatal if it fails)
    if (!string.IsNullOrWhiteSpace(currentPath))
    {
        try { await _storage.DeleteAsync("avatars", currentPath!, ct); }
        catch (Exception ex)
        {
            // optional: log and continue (don't block UX on storage cleanup)
            Console.WriteLine($"[AvatarsController] Delete storage failed: {ex.Message}");
        }
    }

    return NoContent();
}



    // STEP 2: persist the storage path on the owner’s profile
    [HttpPatch("{subjectId:guid}")]
    public async Task<IActionResult> SetAvatarPath(Guid subjectId, [FromBody] SetAvatarPathRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Path)) return BadRequest(new { error = "path is required" });
        if (!await _access.CanEditAsync(subjectId, _current.UserId, ct)) return Forbid();

        if (!BelongsTo(subjectId, req.Path)) return BadRequest(new { error = "path does not belong to this person" });

        var ownerUserId = await _subjects.GetOwnerUserIdAsync(subjectId, ct);
        if (ownerUserId is null) return NotFound(new { error = "Subject not found" });

        await _profiles.UpsertAvatarUrlAsync(ownerUserId.Value, req.Path, ct);
        return NoContent();
    }

    // STEP 3: resolve a signed VIEW url for rendering
    [HttpGet("{subjectId:guid}/url")]
    public async Task<IActionResult> GetViewUrl(Guid subjectId, CancellationToken ct)
    {
        if (!await _access.CanViewAsync(subjectId, _current.UserId, ct)) return Forbid();

        var path = await _subjects.GetAvatarPathBySubjectIdAsync(subjectId, ct);
        if (string.IsNullOrEmpty(path)) return NotFound();

        var signed = await _storage.CreateSignedViewUrlAsync(Bucket, path!, 3600, ct);
        return Ok(new { url = signed });
    }
}
