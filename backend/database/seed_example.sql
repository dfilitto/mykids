-- ============================================================================
-- MyKids - Dados de Exemplo (Desenvolvimento / Testes Locais)
-- Senha de exemplo: "123456" | PIN de exemplo: "1234"
-- (Os hashes abaixo sao gerados via PHP password_hash BCRYPT)
-- ============================================================================

INSERT INTO families (id, name, timezone, currency_code, coins_per_brl, min_redemption_coins)
VALUES (1, 'Familia Silva', 'America/Sao_Paulo', 'BRL', 10, 50)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO guardians (id, family_id, name, email, password_hash, pin_hash, role)
VALUES (
    1,
    1,
    'Maria Silva',
    'maria@exemplo.com',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password: "password" (ajustar no seed PHP)
    NULL,
    'parent'
)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO children (id, family_id, name, nickname, avatar_key, access_code, xp_total, current_level, coins_balance)
VALUES
    (1, 1, 'Lucas Silva', 'Luquinhas', 'avatar_astronaut', 'MK-102030', 120, 2, 80),
    (2, 1, 'Sofia Silva', 'Sofi', 'avatar_unicorn', 'MK-405060', 40, 1, 35)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO level_rewards (id, family_id, child_id, level_required, title, description, icon_key)
VALUES
    (1, 1, NULL, 2, 'Escolher o filme de sexta', 'Voce escolhe o filme e a pipoca da familia!', 'reward_movie'),
    (2, 1, NULL, 3, 'Sorvete no fim de semana', 'Passeio para tomar sorvete com cobertura extra.', 'reward_icecream'),
    (3, 1, NULL, 5, 'Passeio especial no parque', 'Tarde livre no parque ou brinquedo ate R$ 50.', 'reward_trophy')
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT INTO task_templates (id, family_id, created_by, title, description, category_icon, coins_reward, xp_reward, requires_photo, recurrence_type, recurrence_days, start_date)
VALUES
    (1, 1, 1, 'Arrumar a cama', 'Esticar o lencol e organizar os travesseiros ao acordar.', 'task_bed', 10, 20, 1, 'daily', NULL, CURDATE()),
    (2, 1, 1, 'Lavar a louca do almoco', 'Lavar pratos, copos e talheres com cuidado.', 'task_dishes', 20, 30, 1, 'weekly_days', '1,2,3,4,5', CURDATE()),
    (3, 1, 1, 'Fazer licao de casa', 'Completar as atividades da escola e guardar a mochila.', 'task_study', 25, 35, 1, 'weekly_days', '1,2,3,4,5', CURDATE())
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT INTO task_assignments (task_template_id, child_id)
VALUES
    (1, 1),
    (1, 2),
    (2, 1),
    (3, 1),
    (3, 2)
ON DUPLICATE KEY UPDATE is_active = 1;
