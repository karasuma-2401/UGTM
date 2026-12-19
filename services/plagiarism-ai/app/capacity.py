"""PostgreSQL storage telemetry. Never infer a quota from the VPS filesystem."""
from app.config import settings

MIB = 1024**2


def storage_snapshot(con, *, details: bool = False) -> dict:
    sizes = con.execute("""
        SELECT pg_database_size(current_database()) AS database_bytes,
               pg_total_relation_size('integrity.chunks') AS chunks_bytes,
               pg_indexes_size('integrity.chunks') AS indexes_bytes,
               pg_relation_size(to_regclass('integrity.idx_chunks_halfvec_hnsw')) AS halfvec_bytes,
               (SELECT pg_size_bytes(setting || coalesce(unit, 'MB'))
                  FROM pg_settings WHERE name = 'neon.max_cluster_size') AS neon_limit_bytes
    """).fetchone()
    neon = sizes["neon_limit_bytes"] or 0
    limits = [n for n in (neon, settings.database_limit_mib * MIB) if n > 0]
    limit = min(limits) if limits else None
    used = sizes["database_bytes"]
    if neon > 0:
        # Accessible databases are a lower bound, not a provider billing measurement.
        used = con.execute("""
            SELECT sum(pg_database_size(datname))::bigint AS bytes FROM pg_database
            WHERE has_database_privilege(datname, 'CONNECT')
        """).fetchone()["bytes"]
    threshold = next((t for t in (95, 90, 80) if limit and used * 100 >= limit * t), None)
    sizes.update(
        scope="accessible_databases" if neon > 0 else "current_database",
        used_bytes=used, limit_bytes=limit, threshold=threshold,
        remaining_bytes=max(0, limit - used) if limit else None,
        used_percent=round(100 * used / limit, 2) if limit else None,
    )
    if details:
        sizes.update(con.execute("""
            SELECT (SELECT count(*) FROM integrity.sources WHERE is_active) AS active_sources,
                   count(*) AS chunks, count(embedding) AS embeddings FROM integrity.chunks
        """).fetchone())
    return sizes


def exceeds_budget(snapshot: dict, additional_chunks: int = 0) -> bool:
    limit = snapshot["limit_bytes"]
    if not limit:
        return False
    # Include index overhead observed for this corpus. This is an estimate, not a reservation.
    projected = snapshot["used_bytes"]
    if additional_chunks:
        count = snapshot["chunks"]
        cost = snapshot["chunks_bytes"] // count if count else 0
        projected += additional_chunks * max(cost, 4 * settings.embedding_dim)
    return projected * 100 >= limit * 95
