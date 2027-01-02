-- Migration 003: Biblioteca de Modelos de Tarefas (Pronto para futuro CMS)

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

-- Seed inicial de 16 modelos curados (somente se tabela estiver vazia)
INSERT INTO task_presets
    (id, category, age_range, title, description, category_icon, coins_reward, xp_reward, requires_photo, recurrence_type, recurrence_days, sort_order)
VALUES
    -- Quarto & Organizacao
    (1, 'quarto', 'Todas as idades', 'Arrumar a cama ao acordar', 'Esticar o lencol, dobrar a coberta e alinhar os travesseiros.', 'task_bed', 10, 20, 1, 'daily', NULL, 10),
    (2, 'quarto', '4-7 anos', 'Guardar os brinquedos', 'Recolher os brinquedos e deixar o chao do quarto livre.', 'task_broom', 15, 25, 1, 'daily', NULL, 20),
    (3, 'quarto', 'Todas as idades', 'Colocar roupa suja no cesto', 'Nao deixar roupas espalhadas pelo quarto ou banheiro.', 'task_broom', 10, 15, 1, 'daily', NULL, 30),
    (4, 'quarto', '8-13 anos', 'Organizar escrivaninha e quarto', 'Deixar mesa de estudos, livros e roupas no lugar.', 'task_broom', 20, 30, 1, 'weekly_days', '1,3,5', 40),

    -- Ajuda em Casa
    (5, 'casa', '6-10 anos', 'Ajudar a tirar a mesa', 'Levar pratos, copos e talheres para a pia apos a refeicao.', 'task_dishes', 15, 25, 1, 'daily', NULL, 50),
    (6, 'casa', '8-13 anos', 'Lavar a louca do almoco', 'Lavar pratos, copos e talheres e deixar a pia organizada.', 'task_dishes', 25, 35, 1, 'weekly_days', '1,2,3,4,5', 60),
    (7, 'casa', '6-10 anos', 'Alimentar e dar agua ao pet', 'Trocar a agua e colocar racao na medida certa.', 'task_pet', 15, 25, 1, 'daily', NULL, 70),
    (8, 'casa', '6-10 anos', 'Regar as plantas da casa', 'Colocar agua nas plantas sem encharcar os vasos.', 'task_plant', 15, 20, 1, 'weekly_days', '1,3,5', 80),
    (9, 'casa', '8-13 anos', 'Ajudar a guardar as compras', 'Organizar mantimentos na despensa e geladeira.', 'task_star', 20, 30, 1, 'weekly_days', '6', 90),

    -- Estudos & Leitura
    (10, 'estudos', '6-10 anos', 'Fazer a licao de casa', 'Completar todas as tarefas da escola com capricho.', 'task_study', 25, 40, 1, 'weekly_days', '1,2,3,4,5', 100),
    (11, 'estudos', 'Todas as idades', 'Ler por 15 minutos', 'Escolher um livro ou gibi e ler sem telas por 15 min.', 'task_study', 20, 35, 1, 'daily', NULL, 110),
    (12, 'estudos', '6-10 anos', 'Arrumar a mochila da escola', 'Conferir cadernos, estojo e garrafinha para o dia seguinte.', 'task_study', 10, 20, 1, 'weekly_days', '7,1,2,3,4', 120),

    -- Higiene & Habitos
    (13, 'habitos', '4-7 anos', 'Escovar os dentes apos as refeicoes', 'Escovar bem os dentes de manha, apos almoco e antes de dormir.', 'task_tooth', 10, 20, 0, 'daily', NULL, 130),
    (14, 'habitos', '4-7 anos', 'Tomar banho sem precisar pedir', 'Separar a toalha e tomar banho no horario combinado.', 'task_tooth', 15, 25, 0, 'daily', NULL, 140),
    (15, 'habitos', '8-13 anos', 'Respeitar o limite de tempo de tela', 'Encerrar celular, tablet ou video game no horario combinado.', 'task_star', 20, 30, 0, 'daily', NULL, 150),
    (16, 'habitos', 'Todas as idades', 'Dormir no horario combinado', 'Estar na cama pronto para dormir na hora certa.', 'task_bed', 15, 25, 0, 'weekly_days', '7,1,2,3,4', 160)
ON DUPLICATE KEY UPDATE
    category = VALUES(category),
    age_range = VALUES(age_range),
    title = VALUES(title),
    description = VALUES(description);
