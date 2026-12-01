-- Fuente de puntos para reseñas publicadas de titulares verificados.
-- ADD VALUE IF NOT EXISTS es idempotente y no modifica filas existentes.
ALTER TYPE points_source ADD VALUE IF NOT EXISTS 'REVIEW_PUBLISHED';
