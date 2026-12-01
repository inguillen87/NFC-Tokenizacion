-- Votos "¿Te resultó útil?" sobre opiniones públicas. Un voto por persona y opinión.
CREATE TABLE IF NOT EXISTS consumer_review_helpful_votes (
  experience_id uuid NOT NULL REFERENCES consumer_product_experiences(id) ON DELETE CASCADE,
  consumer_id uuid NOT NULL REFERENCES consumers(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (experience_id, consumer_id)
);
CREATE INDEX IF NOT EXISTS idx_consumer_review_helpful_votes_consumer ON consumer_review_helpful_votes(consumer_id, created_at DESC);
