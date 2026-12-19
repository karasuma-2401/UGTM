using UGTM.BuildingBlocks.Domain;
using UGTM.Modules.Identity.Contracts.Authorization;
using UGTM.Modules.Identity.Contracts.FinalSubmissions;
using UGTM.Modules.ThesisManagement.Application.FinalSubmissions;
using UGTM.Modules.ThesisManagement.Application.Storage;
using UGTM.Modules.ThesisManagement.Contracts.FinalSubmissions;
using UGTM.Modules.ThesisManagement.Domain.Enums;

namespace UGTM.Modules.ThesisManagement.Application.Library;

public sealed record ThesisLibraryDocumentDto(string DownloadUrl, DateTimeOffset ExpiresAt);

public sealed class ThesisLibraryDocumentHandler(IThesisLibraryCatalog catalog, ICurrentUser user,
    IFinalSubmissionAuthorityReader authority, IFinalSubmissionStore store, IFinalSubmissionArchiveProofContract proofs,
    IThesisSubmissionObjectStorage storage, TimeProvider clock)
{
    public async Task<Result<ThesisLibraryDocumentDto>> HandleAsync(string slug, CancellationToken token)
    {
        if (!user.IsAuthenticated || user.UserId is not { } actor || actor == Guid.Empty)
            return Result.Failure<ThesisLibraryDocumentDto>(FinalSubmissionErrors.AuthenticationRequired);
        if (await authority.GetAsync(actor, token) is not { IsActive: true })
            return Result.Failure<ThesisLibraryDocumentDto>(FinalSubmissionErrors.AccessDenied);
        var publication = await catalog.GetBySlugAsync(slug, clock.GetUtcNow(), token);
        if (publication is null)
            return Result.Failure<ThesisLibraryDocumentDto>(ThesisLibrarySearch.NotFound);
        var ttl = TimeSpan.FromMinutes(5);
        if (publication.SubmissionId is not { } id)
        {
            if (!ThesisLibraryPublication.IsSafeLegacyObjectKey(publication.DocumentObjectKey)
                || string.IsNullOrWhiteSpace(publication.DocumentFileName))
                return Result.Failure<ThesisLibraryDocumentDto>(ThesisLibrarySearch.NotFound);
            var legacyFileName = publication.DocumentFileName.Trim();
            var legacyInline = legacyFileName.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase);
            var legacyUri = await storage.CreateDownloadUriAsync(publication.DocumentObjectKey!, legacyFileName, ttl, legacyInline, token);
            return Result.Success(new ThesisLibraryDocumentDto(legacyUri.AbsoluteUri, clock.GetUtcNow().Add(ttl)));
        }
        var row = await store.GetByIdAsync(id, token);
        if (row is null || row.IsLegacy || row.Status != FinalSubmissionStatus.ArchiveConfirmed || row.CurrentVersionNo != publication.PackageVersion)
            return Result.Failure<ThesisLibraryDocumentDto>(ThesisLibrarySearch.NotFound);
        var proof = await proofs.GetArchiveProofAsync(row.GroupId, token);
        if (proof.Outcome != ArchiveProofOutcome.Succeeded || proof.SubmissionId != id || proof.PackageId != row.CurrentPackageId
            || proof.PackageVersionNo != publication.PackageVersion || proof.ManifestSha256 != publication.ManifestSha256)
            return Result.Failure<ThesisLibraryDocumentDto>(ThesisLibrarySearch.NotFound);
        var graph = await store.GetPackagesAsync(id, token);
        var fileProof = proof.Files.SingleOrDefault(f => f.FileRole == "ThesisPdf");
        var file = graph.Files.SingleOrDefault(f => f.Id == fileProof?.FileId && f.EntityId == id
            && f.EntityType == SubmissionEntityType.FinalSubmission && f.VersionNo == publication.PackageVersion
            && f.ContentType == "application/pdf" && f.FileSize == fileProof.SizeBytes && f.ChecksumSha256 == fileProof.ChecksumSha256);
        if (file is null || !graph.Links.Any(l => l.PackageId == proof.PackageId && l.SubmissionFileId == file.Id && l.FileRole == "ThesisPdf"))
            return Result.Failure<ThesisLibraryDocumentDto>(ThesisLibrarySearch.NotFound);
        // The explicit publication grants active authenticated readers access only to this bound PDF.
        // No DOCX, previous version, review note or arbitrary storage key is exposed.
        var uri = await storage.CreateDownloadUriAsync(file.ObjectKey, file.FileName, ttl, token);
        return Result.Success(new ThesisLibraryDocumentDto(uri.AbsoluteUri, clock.GetUtcNow().Add(ttl)));
    }
}
