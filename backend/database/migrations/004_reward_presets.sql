-- Migration 004: Biblioteca de Modelos de Premios por Nivel (Pronto para futuro CMS)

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

-- Seed inicial de 16 modelos curados de premios por nivel
INSERT INTO reward_presets
    (id, category, age_range, title, description, icon_key, suggested_level, sort_order)
VALUES
    -- Lazer & Diversao
    (1, 'lazer', 'Todas as idades', 'Escolher o filme da noite', 'Voce decide o filme ou desenho da sessao pipoca em familia!', 'reward_movie', 2, 10),
    (2, 'lazer', '6-10 anos', '+30 min de tela no fim de semana', 'Tempo extra combinado de video game, tablet ou TV no sabado ou domingo.', 'reward_game', 3, 20),
    (3, 'lazer', 'Todas as idades', 'Noite de jogos em familia', 'Escolher o jogo de tabuleiro, cartas ou video game para jogar juntos.', 'reward_game', 4, 30),
    (4, 'lazer', '4-7 anos', 'Cabana na sala com lanterna', 'Montar uma cabana de lencois na sala para brincar e ler historias.', 'reward_camp', 6, 40),

    -- Comidinhas & Passeios
    (5, 'passeios', 'Todas as idades', 'Sorvete ou acai especial', 'Escolher seu sabor e cobertura favoritos na sorveteria ou em casa.', 'reward_icecream', 2, 50),
    (6, 'passeios', 'Todas as idades', 'Escolher o jantar de sexta', 'Voce escolhe o cardapio especial do jantar de sexta-feira!', 'reward_pizza', 3, 60),
    (7, 'passeios', 'Todas as idades', 'Noite da pizza ou hamburguer', 'Comemorar a conquista com uma noite especial de pizza ou lanche.', 'reward_pizza', 5, 70),
    (8, 'passeios', '6-10 anos', 'Passeio no cinema ou parque', 'Um passeio super legal no cinema, parque ou pracinha no fim de semana.', 'reward_park', 8, 80),

    -- Privilegios em Casa
    (9, 'privilegios', 'Todas as idades', 'DJ do carro por 1 semana', 'Escolher a playlist de musicas nos passeios de carro da semana.', 'reward_crown', 2, 90),
    (10, 'privilegios', '6-10 anos', 'Dormir 30 min mais tarde no sabado', 'Direito a ficar acordado um pouquinho a mais na noite de sabado.', 'reward_crown', 3, 100),
    (11, 'privilegios', '8-13 anos', 'Vale-folga de 1 tarefa', 'Pode usar uma vez para pular uma tarefa domestica combinada com o responsavel.', 'reward_trophy', 4, 110),
    (12, 'privilegios', 'Todas as idades', 'Chefe do passeio de domingo', 'Decidir qual atividade ou passeio a familia vai fazer no domingo.', 'reward_crown', 6, 120),

    -- Especiais & Conquistas
    (13, 'especiais', '6-10 anos', 'Livro, gibi ou HQ nova', 'Escolher um livro, manga ou quadrinho novo para sua colecao.', 'reward_book', 5, 130),
    (14, 'especiais', '8-13 anos', 'Noite do pijama com amigo(a)', 'Convidar um amigo ou primo para dormir em casa no fim de semana.', 'reward_camp', 7, 140),
    (15, 'especiais', 'Todas as idades', 'Presente da lista de desejos', 'Escolher um brinquedo, jogo ou item combinado na faixa definida pela familia.', 'reward_gift', 9, 150),
    (16, 'especiais', 'Todas as idades', 'Super Passeio Especial', 'Conquista maxima: parque de diversoes, zoologico, boliche ou passeio inesquecivel!', 'reward_park', 10, 160)
ON DUPLICATE KEY UPDATE
    category = VALUES(category),
    age_range = VALUES(age_range),
    title = VALUES(title),
    description = VALUES(description),
    icon_key = VALUES(icon_key),
    suggested_level = VALUES(suggested_level),
    sort_order = VALUES(sort_order);
