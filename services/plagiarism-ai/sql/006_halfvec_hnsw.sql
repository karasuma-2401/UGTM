-- Only candidate retrieval uses half precision. Keep the original vectors for scoring.
DROP INDEX IF EXISTS integrity.idx_chunks_hnsw;
CREATE INDEX idx_chunks_halfvec_hnsw ON integrity.chunks
    USING hnsw ((embedding::halfvec(1024)) halfvec_cosine_ops);
