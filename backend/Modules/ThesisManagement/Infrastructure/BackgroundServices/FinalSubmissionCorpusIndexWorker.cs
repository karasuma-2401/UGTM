using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Handlers;
using UGTM.Modules.ThesisManagement.Domain.Repositories;

namespace UGTM.Modules.ThesisManagement.Infrastructure.BackgroundServices;

public sealed class FinalSubmissionCorpusIndexWorker(
    IServiceScopeFactory scopeFactory,
    IOptions<PlagiarismAiOptions> options,
    ILogger<FinalSubmissionCorpusIndexWorker> logger) : BackgroundService
{
    private static readonly TimeSpan RecoveryCheckInterval = TimeSpan.FromMinutes(5);
    private readonly TimeSpan _pollingInterval = TimeSpan.FromSeconds(
        Math.Clamp(options.Value.PollingIntervalSeconds, 5, 300));
    private DateTime _lastRecoveryCheckUtc = DateTime.MinValue;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        logger.LogInformation(
            "FinalSubmissionCorpusIndexWorker started. Polling interval: {IntervalSeconds}s.",
            _pollingInterval.TotalSeconds);

        try
        {
            await ProcessCycleAsync(stoppingToken);
            using var timer = new PeriodicTimer(_pollingInterval);
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                await ProcessCycleAsync(stoppingToken);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            logger.LogInformation("FinalSubmissionCorpusIndexWorker is stopping gracefully.");
        }
    }

    private async Task ProcessCycleAsync(CancellationToken cancellationToken)
    {
        try
        {
            await using var scope = scopeFactory.CreateAsyncScope();
            var repository = scope.ServiceProvider.GetRequiredService<IFinalSubmissionCorpusIndexRepository>();
            var executeHandler = scope.ServiceProvider.GetRequiredService<ExecuteFinalSubmissionCorpusIndexHandler>();
            var batchLimit = Math.Clamp(options.Value.BatchResumeSize, 1, 100);
            var workerPartition = options.Value.GetNormalizedWorkerPartition();

            var nowUtc = DateTime.UtcNow;
            if (nowUtc - _lastRecoveryCheckUtc >= RecoveryCheckInterval)
            {
                _lastRecoveryCheckUtc = nowUtc;
                var missingStorageCandidates = await repository.GetRecoverableMissingStorageAsync(
                    limit: batchLimit,
                    cancellationToken: cancellationToken);
                if (missingStorageCandidates.Count > 0)
                {
                    await executeHandler.RecoverMissingStorageEntriesAsync(
                        missingStorageCandidates,
                        cancellationToken);
                }
            }

            var activeEntries = await repository.GetActiveOrPendingAsync(
                limit: batchLimit,
                workerPartition: workerPartition,
                cancellationToken: cancellationToken);

            foreach (var entry in activeEntries)
            {
                if (cancellationToken.IsCancellationRequested)
                {
                    break;
                }

                try
                {
                    await executeHandler.ExecuteAsync(entry, cancellationToken);
                }
                catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    logger.LogError(
                        ex,
                        "Error processing corpus index {IndexId} for FinalSubmission {SubmissionId} v{Version}",
                        entry.Id,
                        entry.FinalSubmissionId,
                        entry.VersionNo);
                }
            }
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to run final submission corpus index worker cycle.");
        }
    }
}
