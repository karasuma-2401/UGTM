using System.Text.Json;
using UGTM.Modules.DefenseCouncil.Domain.Entities;

namespace UGTM.Modules.DefenseCouncil.Application.ScoreSummaries;

public sealed record ResolvedStudentComponent(
    string ComponentCode,
    string ComponentName,
    string Source,
    decimal Score,
    decimal Weight);

public sealed record ResolvedStudentScore(
    decimal FinalScore,
    IReadOnlyList<ResolvedStudentComponent> Components);

/// <summary>
/// Resolves per-student component scores and weighted final score from an immutable score revision,
/// excluding any source ballots marked with <c>IsIgnoredInCalculation</c> both in live facts
/// and in the revision's immutable source snapshot.
/// </summary>
public static class StudentScoreCalculationHelper
{
    public static ResolvedStudentScore Resolve(
        ScoreSummaryRevision revision,
        IReadOnlyList<ScoreSummaryComponent> revisionComponents,
        ScoreFacts? facts,
        Guid studentId)
    {
        var activeComponents = revisionComponents
            .Where(c => c.RevisionId == revision.Id && !c.IsIgnoredInCalculation && c.Weight > 0)
            .OrderBy(c => c.ComponentCode, StringComparer.Ordinal)
            .ToArray();

        var hasPerStudentDetails = facts?.Details.Any(d => d.StudentId == studentId) == true;
        var ignoredSourceIds = CollectIgnoredSourceIds(revision.SourceSnapshot, facts);

        var resolvedComponents = new List<ResolvedStudentComponent>(activeComponents.Length);
        foreach (var component in activeComponents)
        {
            var resolvedScore = hasPerStudentDetails && facts is not null
                ? ResolveStudentComponentScore(component, facts, ignoredSourceIds, studentId) ?? component.Score
                : component.Score;

            resolvedComponents.Add(new ResolvedStudentComponent(
                component.ComponentCode,
                component.ComponentName ?? component.ComponentCode,
                component.Source ?? string.Empty,
                resolvedScore,
                component.Weight));
        }

        decimal finalScore;
        if (hasPerStudentDetails)
        {
            var totalWeight = revision.TotalWeight > 0
                ? revision.TotalWeight
                : activeComponents.Sum(c => c.Weight);

            finalScore = totalWeight > 0
                ? Math.Round(resolvedComponents.Sum(c => c.Score * c.Weight) / totalWeight, 2, MidpointRounding.AwayFromZero)
                : revision.FinalScore;
        }
        else
        {
            finalScore = revision.FinalScore;
        }

        return new ResolvedStudentScore(finalScore, resolvedComponents);
    }

    private static decimal? ResolveStudentComponentScore(
        ScoreSummaryComponent component,
        ScoreFacts facts,
        IReadOnlySet<Guid> ignoredSourceIds,
        Guid studentId)
    {
        if (string.IsNullOrWhiteSpace(component.SourceReferences))
        {
            return null;
        }

        try
        {
            using var doc = JsonDocument.Parse(component.SourceReferences);
            if (doc.RootElement.ValueKind != JsonValueKind.Array)
            {
                return null;
            }

            var acceptedEvalIds = new List<Guid>();
            foreach (var elem in doc.RootElement.EnumerateArray())
            {
                var idStr = elem.ValueKind == JsonValueKind.String ? elem.GetString() : null;
                if (Guid.TryParse(idStr, out var evalId) && !ignoredSourceIds.Contains(evalId))
                {
                    acceptedEvalIds.Add(evalId);
                }
            }

            if (acceptedEvalIds.Count == 0)
            {
                return null;
            }

            var hasAnyStudentSpecificScore = false;
            var sourceScores = new List<decimal>(acceptedEvalIds.Count);

            foreach (var evalId in acceptedEvalIds)
            {
                var studentDetails = facts.Details
                    .Where(d => d.EvaluationId == evalId && d.StudentId == studentId)
                    .ToList();
                if (studentDetails.Count > 0)
                {
                    hasAnyStudentSpecificScore = true;
                    sourceScores.Add(Math.Round(studentDetails.Sum(d => d.Score), 2, MidpointRounding.AwayFromZero));
                    continue;
                }

                // If another accepted source in the same component was graded per-student, include a
                // group-level accepted source in the average so mixed council ballots combine accurately.
                var hasAnyPerStudentDetailForSource = facts.Details.Any(d => d.EvaluationId == evalId && d.StudentId.HasValue);
                if (!hasAnyPerStudentDetailForSource && TryGetGroupLevelScore(facts, evalId, out var groupScore))
                {
                    sourceScores.Add(groupScore);
                }
            }

            return hasAnyStudentSpecificScore && sourceScores.Count > 0
                ? Math.Round(sourceScores.Average(), 2, MidpointRounding.AwayFromZero)
                : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private static bool TryGetGroupLevelScore(ScoreFacts facts, Guid evalId, out decimal score)
    {
        var advisor = facts.Advisors.FirstOrDefault(a => a.Id == evalId && !a.IsIgnoredInCalculation);
        if (advisor is not null)
        {
            score = advisor.Score;
            return true;
        }

        var reviewer = facts.Evaluations.FirstOrDefault(r => r.Id == evalId && !r.IsIgnoredInCalculation && r.Score.HasValue);
        if (reviewer is not null)
        {
            score = reviewer.Score!.Value;
            return true;
        }

        var council = facts.Scores.FirstOrDefault(s => s.Id == evalId && !s.IsIgnoredInCalculation);
        if (council is not null)
        {
            score = council.Score;
            return true;
        }

        score = 0m;
        return false;
    }

    private static HashSet<Guid> CollectIgnoredSourceIds(string? sourceSnapshot, ScoreFacts? facts)
    {
        var ignoredIds = new HashSet<Guid>();

        if (facts is not null)
        {
            foreach (var advisor in facts.Advisors)
            {
                if (advisor.IsIgnoredInCalculation)
                {
                    ignoredIds.Add(advisor.Id);
                }
            }

            foreach (var reviewer in facts.Evaluations)
            {
                if (reviewer.IsIgnoredInCalculation)
                {
                    ignoredIds.Add(reviewer.Id);
                }
            }

            foreach (var score in facts.Scores)
            {
                if (score.IsIgnoredInCalculation)
                {
                    ignoredIds.Add(score.Id);
                }
            }
        }

        if (string.IsNullOrWhiteSpace(sourceSnapshot))
        {
            return ignoredIds;
        }

        try
        {
            using var json = JsonDocument.Parse(sourceSnapshot);
            var root = json.RootElement;
            if (root.ValueKind != JsonValueKind.Array
                || root.GetArrayLength() < 12
                || root[0].ValueKind != JsonValueKind.String
                || root[0].GetString() != "ThesisScoreInputs:v1")
            {
                return ignoredIds;
            }

            var advisorElem = root[7];
            if (advisorElem.ValueKind == JsonValueKind.Array
                && advisorElem.GetArrayLength() >= 8
                && advisorElem[7].ValueKind == JsonValueKind.True
                && advisorElem[0].ValueKind == JsonValueKind.String
                && Guid.TryParse(advisorElem[0].GetString(), out var advisorId))
            {
                ignoredIds.Add(advisorId);
            }

            var reviewerElem = root[8];
            if (reviewerElem.ValueKind == JsonValueKind.Array
                && reviewerElem.GetArrayLength() >= 15
                && reviewerElem[14].ValueKind == JsonValueKind.True
                && reviewerElem[9].ValueKind == JsonValueKind.String
                && Guid.TryParse(reviewerElem[9].GetString(), out var reviewerEvalId))
            {
                ignoredIds.Add(reviewerEvalId);
            }

            var scoresElem = root[11];
            if (scoresElem.ValueKind == JsonValueKind.Array)
            {
                foreach (var scoreElem in scoresElem.EnumerateArray())
                {
                    if (scoreElem.ValueKind == JsonValueKind.Array
                        && scoreElem.GetArrayLength() >= 5
                        && scoreElem[4].ValueKind == JsonValueKind.True
                        && scoreElem[0].ValueKind == JsonValueKind.String
                        && Guid.TryParse(scoreElem[0].GetString(), out var scoreId))
                    {
                        ignoredIds.Add(scoreId);
                    }
                }
            }
        }
        catch (JsonException)
        {
            // Ignore malformed snapshots safely and rely on live facts.
        }

        return ignoredIds;
    }
}
