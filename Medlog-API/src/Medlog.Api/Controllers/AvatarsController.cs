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

        // Return a PUT url to our proxy (so the app can upload without secrets)
        var uploadUrl = Url.ActionLink(
            action: nameof(UploadProxy),
            controller: "Avatars",
            values: new { subjectId = body.SubjectId, path = objectPath },
            protocol: Request.Scheme);

        // match what your FE expects: { uploadUrl, path }
        return Ok(new { uploadUrl, path = objectPath });
    }

    // STEP 1.5: the proxy endpoint the client PUTs the file to
    // PUT /api/v1/avatars/upload?subjectId=...&path=...
    [HttpPut("upload")]
    public async Task<IActionResult> UploadProxy([FromQuery] Guid subjectId, [FromQuery] string path, CancellationToken ct)
    {
        if (subjectId == Guid.Empty || string.IsNullOrWhiteSpace(path)) return BadRequest();
        if (!await _access.CanEditAsync(subjectId, _current.UserId, ct)) return Forbid();

        var contentType = Request.ContentType ?? "application/octet-stream";
        await _storage.UploadAsync("avatars", path, Request.Body, contentType, upsert: true, ct);
        return NoContent();
    }

    // STEP 2: persist the storage path on the owner’s profile
    [HttpPatch("{subjectId:guid}")]
    public async Task<IActionResult> SetAvatarPath(Guid subjectId, [FromBody] SetAvatarPathRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Path)) return BadRequest(new { error = "path is required" });
        if (!await _access.CanEditAsync(subjectId, _current.UserId, ct)) return Forbid();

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
