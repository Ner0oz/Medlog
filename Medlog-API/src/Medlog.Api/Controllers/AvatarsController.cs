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
        public string Path { get; set; } = default!; // object path in bucket
    }

    // STEP 1 (client): ask for a signed upload URL to PUT the image to Supabase Storage.
    // We DO NOT persist avatar_url yet (upload might fail on the client).

    [HttpPost("upload-url")]
    public async Task<IActionResult> CreateUploadUrl(
        [FromBody] CreateUploadUrlRequest body,
        CancellationToken ct)
    {
        if (body is null) return BadRequest();
        // TODO: authorize: ISubjectAccessService.CanEditAsync(body.SubjectId, _current.UserId, ct)

        var safeName = Path.GetFileName(string.IsNullOrWhiteSpace(body.FileName) ? "avatar.jpg" : body.FileName);
        var objectPath = $"{body.SubjectId}/{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}_{safeName}";

        var res = await _storage.CreateSignedUploadUrlAsync(Bucket, objectPath, upsert: true, ct);
        var uploadUrl = res.UploadUrl;
        var finalPath  = res.ObjectPath;

        return Ok(new { uploadUrl, path = finalPath });
    }

    // STEP 2 (client): confirm the upload and persist the path to the owner's profile (avatar_url).
    // If the subject has no profile row yet, this Upsert call should create/update accordingly.
    [HttpPatch("{subjectId:guid}")]
    public async Task<IActionResult> SetAvatarPath(Guid subjectId, [FromBody] SetAvatarPathRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Path)) return BadRequest(new { error = "path is required" });

        if (!await _access.CanEditAsync(subjectId, _current.UserId, ct))
            return Forbid();

        var ownerUserId = await _subjects.GetOwnerUserIdAsync(subjectId, ct);
        if (ownerUserId is null) return NotFound(new { error = "Subject not found" });

        await _profiles.UpsertAvatarUrlAsync(ownerUserId.Value, req.Path, ct);
        return NoContent();
    }

    // Render: Get a signed VIEW url for the subject's avatar.
    // If no avatar stored, return 404 (your UI can fallback to a placeholder).
    [HttpGet("{subjectId:guid}/url")]
    public async Task<IActionResult> GetViewUrl(Guid subjectId, CancellationToken ct)
    {
        // read access is enough; you can tighten to CanView
        if (!await _access.CanViewAsync(subjectId, _current.UserId, ct))
            return Forbid();

        var path = await _subjects.GetAvatarPathBySubjectIdAsync(subjectId, ct);
        if (string.IsNullOrEmpty(path)) return NotFound();

        var signed = await _storage.CreateSignedViewUrlAsync(Bucket, path!, expiresInSeconds: 3600, ct);
        return Ok(new { url = signed });
    }
}
