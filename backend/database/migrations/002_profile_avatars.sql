-- Migration 002: Suporte a avatar e foto de perfil para responsaveis e criancas
ALTER TABLE guardians
    ADD COLUMN IF NOT EXISTS avatar_key VARCHAR(40) NOT NULL DEFAULT 'person_mom' AFTER pin_hash,
    ADD COLUMN IF NOT EXISTS avatar_photo_path VARCHAR(255) NULL DEFAULT NULL AFTER avatar_key;

ALTER TABLE children
    ADD COLUMN IF NOT EXISTS avatar_photo_path VARCHAR(255) NULL DEFAULT NULL AFTER avatar_key;
