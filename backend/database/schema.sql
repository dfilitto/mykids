-- ============================================================================
-- MyKids - Schema MySQL 8 / MariaDB (Hostinger)
-- Engine: InnoDB | Charset: utf8mb4_unicode_ci
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET foreign_key_checks = 0;

-- ----------------------------------------------------------------------------
-- 1. Familias (Multi-tenant + configuracoes financeiras + preparo para CMS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS families (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    timezone VARCHAR(64) NOT NULL DEFAULT 'America/Sao_Paulo',
    currency_code CHAR(3) NOT NULL DEFAULT 'BRL',
    coins_per_brl INT UNSIGNED NOT NULL DEFAULT 10 COMMENT 'Ex: 10 coins = R$ 1,00 (100 coins = R$ 10,00)',
    min_redemption_coins INT UNSIGNED NOT NULL DEFAULT 50,
    plan_code VARCHAR(32) NOT NULL DEFAULT 'free' COMMENT 'Preparado para futuro CMS',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_families_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Responsaveis (Pai / Mae / Futuro Super Admin CMS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS guardians (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    family_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(190) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    pin_hash VARCHAR(255) NULL COMMENT 'PIN 4 digitos para sair do modo crianca no celular compartilhado',
    avatar_key VARCHAR(40) NOT NULL DEFAULT 'person_mom',
    avatar_photo_path VARCHAR(255) NULL DEFAULT NULL,
    wallpaper_key VARCHAR(40) NOT NULL DEFAULT 'wall_none',
    role ENUM('parent', 'super_admin') NOT NULL DEFAULT 'parent',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    last_login_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_guardians_email (email),
    KEY idx_guardians_family (family_id),
    CONSTRAINT fk_guardians_family
        FOREIGN KEY (family_id) REFERENCES families (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Criancas (Filhos vinculados a familia)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS children (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    family_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(120) NOT NULL,
    nickname VARCHAR(60) NULL,
    birth_date DATE NULL,
    avatar_key VARCHAR(40) NOT NULL DEFAULT 'fantasy_astronaut',
    avatar_photo_path VARCHAR(255) NULL DEFAULT NULL,
    theme_key VARCHAR(30) NOT NULL DEFAULT 'purple',
    piggy_key VARCHAR(40) NOT NULL DEFAULT 'piggy_classic',
    wallpaper_key VARCHAR(40) NOT NULL DEFAULT 'wall_none',
    access_code VARCHAR(16) NOT NULL COMMENT 'Codigo unico de login infantil, ex: MK-482917',
    code_version INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Incrementado ao regenerar codigo para invalidar tokens antigos',
    xp_total INT UNSIGNED NOT NULL DEFAULT 0,
    current_level INT UNSIGNED NOT NULL DEFAULT 1,
    coins_balance INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Saldo disponivel para resgate ou cofrinho',
    coins_locked_goals INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Total reservado em metas de cofrinho ativas',
    current_streak INT UNSIGNED NOT NULL DEFAULT 0,
    best_streak INT UNSIGNED NOT NULL DEFAULT 0,
    last_streak_date DATE NULL DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_children_access_code (access_code),
    KEY idx_children_family (family_id, is_active),
    CONSTRAINT fk_children_family
        FOREIGN KEY (family_id) REFERENCES families (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Templates de Tarefas (Avulsas e Recorrentes)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS task_templates (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    family_id BIGINT UNSIGNED NOT NULL,
    created_by BIGINT UNSIGNED NOT NULL,
    preset_id BIGINT UNSIGNED NULL DEFAULT NULL,
    title VARCHAR(140) NOT NULL,
    description TEXT NULL,
    category_icon VARCHAR(40) NOT NULL DEFAULT 'task_star',
    coins_reward INT UNSIGNED NOT NULL DEFAULT 10,
    xp_reward INT UNSIGNED NOT NULL DEFAULT 20,
    requires_photo TINYINT(1) NOT NULL DEFAULT 1,
    recurrence_type ENUM('once', 'daily', 'weekly_days') NOT NULL DEFAULT 'daily',
    recurrence_days VARCHAR(20) NULL COMMENT 'ISO-8601 dias separados por virgula: 1=Seg .. 7=Dom. Ex: 1,2,3,4,5',
    start_date DATE NOT NULL,
    end_date DATE NULL DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_task_templates_family (family_id, is_active),
    KEY idx_task_templates_dates (family_id, start_date, end_date),
    CONSTRAINT fk_task_templates_family
        FOREIGN KEY (family_id) REFERENCES families (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_task_templates_creator
        FOREIGN KEY (created_by) REFERENCES guardians (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Atribuicao de Tarefas para 1 ou mais Filhos (N:N)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS task_assignments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    task_template_id BIGINT UNSIGNED NOT NULL,
    child_id BIGINT UNSIGNED NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_assignment_template_child (task_template_id, child_id),
    KEY idx_assignments_child (child_id, is_active),
    CONSTRAINT fk_assignments_template
        FOREIGN KEY (task_template_id) REFERENCES task_templates (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_assignments_child
        FOREIGN KEY (child_id) REFERENCES children (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Execucoes Diarias das Tarefas + Foto e Validacao
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS task_executions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    family_id BIGINT UNSIGNED NOT NULL,
    task_template_id BIGINT UNSIGNED NOT NULL,
    child_id BIGINT UNSIGNED NOT NULL,
    scheduled_date DATE NOT NULL COMMENT 'Data no fuso horario da familia',
    status ENUM('in_review', 'approved', 'rejected') NOT NULL DEFAULT 'in_review',
    child_note TEXT NULL,
    photo_path VARCHAR(255) NULL COMMENT 'Caminho relativo em storage/uploads; NULL apos exclusao',
    photo_status ENUM('none', 'stored', 'deleted_on_review', 'deleted_expired') NOT NULL DEFAULT 'none',
    photo_uploaded_at TIMESTAMP NULL DEFAULT NULL,
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_by BIGINT UNSIGNED NULL DEFAULT NULL,
    reviewed_at TIMESTAMP NULL DEFAULT NULL,
    review_note TEXT NULL,
    allow_resubmit TINYINT(1) NOT NULL DEFAULT 0,
    resubmit_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
    coins_awarded INT UNSIGNED NOT NULL DEFAULT 0,
    xp_awarded INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_execution_day (task_template_id, child_id, scheduled_date),
    KEY idx_executions_family_status (family_id, status, scheduled_date),
    KEY idx_executions_child_date (child_id, scheduled_date),
    KEY idx_executions_photo_cleanup (photo_status, photo_uploaded_at),
    CONSTRAINT fk_executions_family
        FOREIGN KEY (family_id) REFERENCES families (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_executions_template
        FOREIGN KEY (task_template_id) REFERENCES task_templates (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_executions_child
        FOREIGN KEY (child_id) REFERENCES children (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_executions_reviewer
        FOREIGN KEY (reviewed_by) REFERENCES guardians (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. Premios por Nivel (Globais da familia ou especificos de uma crianca)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS level_rewards (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    family_id BIGINT UNSIGNED NOT NULL,
    preset_id BIGINT UNSIGNED NULL DEFAULT NULL,
    child_id BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'NULL = valido para todos os filhos da familia',
    level_required INT UNSIGNED NOT NULL,
    title VARCHAR(140) NOT NULL,
    description TEXT NULL,
    icon_key VARCHAR(40) NOT NULL DEFAULT 'reward_trophy',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_level_rewards_family_level (family_id, level_required, is_active),
    KEY idx_level_rewards_child (child_id),
    CONSTRAINT fk_level_rewards_family
        FOREIGN KEY (family_id) REFERENCES families (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_level_rewards_child
        FOREIGN KEY (child_id) REFERENCES children (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. Premios Desbloqueados pelas Criancas
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS child_unlocked_rewards (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    family_id BIGINT UNSIGNED NOT NULL,
    child_id BIGINT UNSIGNED NOT NULL,
    level_reward_id BIGINT UNSIGNED NOT NULL,
    status ENUM('pending_delivery', 'delivered') NOT NULL DEFAULT 'pending_delivery',
    unlocked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    delivered_at TIMESTAMP NULL DEFAULT NULL,
    delivered_by BIGINT UNSIGNED NULL DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_child_reward (child_id, level_reward_id),
    KEY idx_unlocked_family_status (family_id, status),
    CONSTRAINT fk_unlocked_family
        FOREIGN KEY (family_id) REFERENCES families (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_unlocked_child
        FOREIGN KEY (child_id) REFERENCES children (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_unlocked_reward
        FOREIGN KEY (level_reward_id) REFERENCES level_rewards (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_unlocked_deliverer
        FOREIGN KEY (delivered_by) REFERENCES guardians (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. Extrato Financeiro de Coins (Ledger Imutavel)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS coin_transactions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    family_id BIGINT UNSIGNED NOT NULL,
    child_id BIGINT UNSIGNED NOT NULL,
    type ENUM(
        'earn_task',
        'redeem_request',
        'redeem_refund',
        'goal_deposit',
        'goal_withdraw',
        'bonus_manual',
        'adjustment'
    ) NOT NULL,
    amount INT NOT NULL COMMENT 'Positivo = entrada no saldo livre; Negativo = saida do saldo livre',
    balance_after INT UNSIGNED NOT NULL,
    reference_type VARCHAR(40) NULL COMMENT 'task_execution | redemption_request | savings_goal | manual',
    reference_id BIGINT UNSIGNED NULL,
    description VARCHAR(200) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_coin_tx_child_created (child_id, created_at DESC),
    KEY idx_coin_tx_family (family_id, created_at DESC),
    CONSTRAINT fk_coin_tx_family
        FOREIGN KEY (family_id) REFERENCES families (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_coin_tx_child
        FOREIGN KEY (child_id) REFERENCES children (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. Solicitacoes de Resgate de Mesada (Troca de Coins por Dinheiro)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS redemption_requests (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    family_id BIGINT UNSIGNED NOT NULL,
    child_id BIGINT UNSIGNED NOT NULL,
    coins_amount INT UNSIGNED NOT NULL,
    coins_per_brl_snapshot INT UNSIGNED NOT NULL COMMENT 'Taxa vigente no momento da solicitacao',
    money_amount_cents INT UNSIGNED NOT NULL COMMENT 'Valor em centavos (ex: 1000 = R$ 10,00)',
    status ENUM('pending', 'approved', 'paid', 'rejected') NOT NULL DEFAULT 'pending',
    child_note VARCHAR(200) NULL,
    guardian_note VARCHAR(200) NULL,
    reviewed_by BIGINT UNSIGNED NULL DEFAULT NULL,
    reviewed_at TIMESTAMP NULL DEFAULT NULL,
    paid_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_redemptions_family_status (family_id, status, created_at DESC),
    KEY idx_redemptions_child (child_id, created_at DESC),
    CONSTRAINT fk_redemptions_family
        FOREIGN KEY (family_id) REFERENCES families (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_redemptions_child
        FOREIGN KEY (child_id) REFERENCES children (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_redemptions_reviewer
        FOREIGN KEY (reviewed_by) REFERENCES guardians (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. Cofrinho de Metas (Educacao Financeira - Poupanca)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS savings_goals (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    family_id BIGINT UNSIGNED NOT NULL,
    child_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(120) NOT NULL,
    icon_key VARCHAR(40) NOT NULL DEFAULT 'goal_piggy',
    target_coins INT UNSIGNED NOT NULL,
    saved_coins INT UNSIGNED NOT NULL DEFAULT 0,
    status ENUM('active', 'completed', 'cancelled') NOT NULL DEFAULT 'active',
    completed_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_goals_child_status (child_id, status),
    CONSTRAINT fk_goals_family
        FOREIGN KEY (family_id) REFERENCES families (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_goals_child
        FOREIGN KEY (child_id) REFERENCES children (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. Tokens de Dispositivo (Expo Push Notifications)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS device_tokens (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    family_id BIGINT UNSIGNED NOT NULL,
    owner_type ENUM('guardian', 'child') NOT NULL,
    owner_id BIGINT UNSIGNED NOT NULL,
    expo_push_token VARCHAR(255) NOT NULL,
    platform ENUM('android', 'ios', 'web') NOT NULL DEFAULT 'android',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_device_token (expo_push_token),
    KEY idx_device_owner (owner_type, owner_id, is_active),
    CONSTRAINT fk_device_tokens_family
        FOREIGN KEY (family_id) REFERENCES families (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. Auditoria Leve (Seguranca e Preparo para Futuro CMS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    family_id BIGINT UNSIGNED NULL,
    actor_type ENUM('guardian', 'child', 'system', 'admin') NOT NULL,
    actor_id BIGINT UNSIGNED NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(60) NULL,
    entity_id BIGINT UNSIGNED NULL,
    metadata JSON NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_audit_family_created (family_id, created_at DESC),
    KEY idx_audit_action (action, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 14. Modelos Pre-definidos de Tarefas (Biblioteca pronta para futuro CMS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS task_presets (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    category ENUM('quarto', 'casa', 'estudos', 'habitos') NOT NULL DEFAULT 'quarto',
    age_range VARCHAR(40) NOT NULL DEFAULT 'Todas as idades',
    title VARCHAR(140) NOT NULL,
    description TEXT NULL,
    category_icon VARCHAR(40) NOT NULL DEFAULT 'task_star',
    coins_reward INT UNSIGNED NOT NULL DEFAULT 15,
    xp_reward INT UNSIGNED NOT NULL DEFAULT 25,
    requires_photo TINYINT(1) NOT NULL DEFAULT 1,
    recurrence_type ENUM('once', 'daily', 'weekly_days') NOT NULL DEFAULT 'daily',
    recurrence_days VARCHAR(20) NULL DEFAULT NULL,
    sort_order INT UNSIGNED NOT NULL DEFAULT 100,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_presets_active_sort (is_active, category, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 15. Modelos Pre-definidos de Premios (Biblioteca pronta para futuro CMS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reward_presets (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    category ENUM('lazer', 'passeios', 'privilegios', 'especiais') NOT NULL DEFAULT 'lazer',
    age_range VARCHAR(40) NOT NULL DEFAULT 'Todas as idades',
    title VARCHAR(140) NOT NULL,
    description TEXT NULL,
    icon_key VARCHAR(40) NOT NULL DEFAULT 'reward_trophy',
    suggested_level INT UNSIGNED NOT NULL DEFAULT 2,
    sort_order INT UNSIGNED NOT NULL DEFAULT 100,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_reward_presets_active_sort (is_active, category, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET foreign_key_checks = 1;
