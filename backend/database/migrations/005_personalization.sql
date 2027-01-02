-- Migration 005: Personalizacao Visual (Tema de Cores, Mascote do Porquinho e Papel de Parede)

ALTER TABLE children
    ADD COLUMN theme_key VARCHAR(30) NOT NULL DEFAULT 'purple' AFTER avatar_photo_path,
    ADD COLUMN piggy_key VARCHAR(40) NOT NULL DEFAULT 'piggy_classic' AFTER theme_key,
    ADD COLUMN wallpaper_key VARCHAR(40) NOT NULL DEFAULT 'wall_none' AFTER piggy_key;

ALTER TABLE guardians
    ADD COLUMN wallpaper_key VARCHAR(40) NOT NULL DEFAULT 'wall_none' AFTER avatar_photo_path;
