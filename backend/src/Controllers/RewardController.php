<?php

declare(strict_types=1);

namespace MyKids\Controllers;

use MyKids\Core\AuditLogger;
use MyKids\Core\Database;
use MyKids\Core\Request;
use MyKids\Core\Response;
use MyKids\Core\Validator;
use MyKids\Services\PushService;

final class RewardController
{
    public static function index(Request $request): void
    {
        $auth = $request->auth;
        $familyId = (int) $auth['family_id'];
        $pdo = Database::connection();

        if ($auth['actor_type'] === 'child') {
            $childId = (int) $auth['child_id'];
            $stmt = $pdo->prepare(
                'SELECT lr.*, cur.id AS unlocked_id, cur.status AS unlocked_status,
                        cur.unlocked_at, cur.delivered_at
                 FROM level_rewards lr
                 LEFT JOIN child_unlocked_rewards cur
                     ON cur.level_reward_id = lr.id AND cur.child_id = :child_id
                 WHERE lr.family_id = :family_id
                   AND lr.is_active = 1
                   AND (lr.child_id IS NULL OR lr.child_id = :child_id_match)
                 ORDER BY lr.level_required ASC, lr.id ASC'
            );
            $stmt->execute([
                ':child_id' => $childId,
                ':family_id' => $familyId,
                ':child_id_match' => $childId,
            ]);

            $rewards = [];
            foreach ($stmt->fetchAll() as $row) {
                $rewards[] = [
                    'id' => (int) $row['id'],
                    'level_required' => (int) $row['level_required'],
                    'title' => (string) $row['title'],
                    'description' => $row['description'],
                    'icon_key' => (string) $row['icon_key'],
                    'unlocked' => $row['unlocked_id'] !== null,
                    'unlocked_id' => $row['unlocked_id'] !== null ? (int) $row['unlocked_id'] : null,
                    'delivery_status' => $row['unlocked_status'],
                    'unlocked_at' => $row['unlocked_at'],
                    'delivered_at' => $row['delivered_at'],
                ];
            }

            Response::json(['rewards' => $rewards]);
        }

        // Visao do responsavel: catalogo de premios + lista de premios desbloqueados pelos filhos
        $stmtCatalog = $pdo->prepare(
            'SELECT lr.*, c.name AS child_name
             FROM level_rewards lr
             LEFT JOIN children c ON c.id = lr.child_id
             WHERE lr.family_id = :family_id AND lr.is_active = 1
             ORDER BY lr.level_required ASC, lr.id ASC'
        );
        $stmtCatalog->execute([':family_id' => $familyId]);

        $catalog = [];
        foreach ($stmtCatalog->fetchAll() as $row) {
            $catalog[] = [
                'id' => (int) $row['id'],
                'child_id' => $row['child_id'] !== null ? (int) $row['child_id'] : null,
                'child_name' => $row['child_name'],
                'level_required' => (int) $row['level_required'],
                'title' => (string) $row['title'],
                'description' => $row['description'],
                'icon_key' => (string) $row['icon_key'],
                'is_active' => (bool) $row['is_active'],
            ];
        }

        $stmtUnlocked = $pdo->prepare(
            'SELECT cur.id, cur.child_id, cur.level_reward_id, cur.status, cur.unlocked_at, cur.delivered_at,
                    c.name AS child_name, c.nickname AS child_nickname,
                    lr.level_required, lr.title AS reward_title, lr.icon_key
             FROM child_unlocked_rewards cur
             INNER JOIN children c ON c.id = cur.child_id
             INNER JOIN level_rewards lr ON lr.id = cur.level_reward_id
             WHERE cur.family_id = :family_id
             ORDER BY FIELD(cur.status, "pending_delivery", "delivered"), cur.unlocked_at DESC'
        );
        $stmtUnlocked->execute([':family_id' => $familyId]);

        $unlocked = [];
        foreach ($stmtUnlocked->fetchAll() as $u) {
            $unlocked[] = [
                'id' => (int) $u['id'],
                'child_id' => (int) $u['child_id'],
                'child_name' => (string) ($u['child_nickname'] ?: $u['child_name']),
                'level_reward_id' => (int) $u['level_reward_id'],
                'level_required' => (int) $u['level_required'],
                'title' => (string) $u['reward_title'],
                'icon_key' => (string) $u['icon_key'],
                'status' => (string) $u['status'],
                'unlocked_at' => (string) $u['unlocked_at'],
                'delivered_at' => $u['delivered_at'],
            ];
        }

        Response::json([
            'rewards' => $catalog,
            'unlocked_rewards' => $unlocked,
        ]);
    }

    public static function store(Request $request): void
    {
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];

        $title = Validator::cleanString($request->input('title', ''), 140);
        $description = $request->input('description') !== null ? Validator::cleanString($request->input('description'), 500) : null;
        if ($description === '') {
            $description = null;
        }
        $levelRequired = (int) $request->input('level_required', 0);
        $iconKey = Validator::cleanString($request->input('icon_key', 'reward_trophy'), 40) ?: 'reward_trophy';
        $childIdRaw = $request->input('child_id');
        $childId = ($childIdRaw !== null && (int) $childIdRaw > 0) ? (int) $childIdRaw : null;

        $errors = [];
        if (mb_strlen($title, 'UTF-8') < 2) {
            $errors['title'] = 'Informe o nome do premio (minimo 2 caracteres).';
        }
        if ($levelRequired < 2 || $levelRequired > 100) {
            $errors['level_required'] = 'O nivel do premio deve ser entre 2 e 100.';
        }

        $pdo = Database::connection();
        if ($childId !== null) {
            $check = $pdo->prepare('SELECT id FROM children WHERE id = :id AND family_id = :fid LIMIT 1');
            $check->execute([':id' => $childId, ':fid' => $familyId]);
            if (!$check->fetch()) {
                $errors['child_id'] = 'Crianca invalida nesta familia.';
            }
        }

        if ($errors !== []) {
            Response::error('VALIDATION_ERROR', 'Dados invalidos ao cadastrar premio.', 422, $errors);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO level_rewards (family_id, child_id, level_required, title, description, icon_key)
             VALUES (:family_id, :child_id, :level_required, :title, :description, :icon_key)'
        );
        $stmt->execute([
            ':family_id' => $familyId,
            ':child_id' => $childId,
            ':level_required' => $levelRequired,
            ':title' => $title,
            ':description' => $description,
            ':icon_key' => $iconKey,
        ]);

        $rewardId = (int) $pdo->lastInsertId();
        AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'level_reward_created', 'level_reward', $rewardId);

        Response::json([
            'id' => $rewardId,
            'child_id' => $childId,
            'level_required' => $levelRequired,
            'title' => $title,
            'description' => $description,
            'icon_key' => $iconKey,
            'is_active' => true,
        ], 201, 'Premio de nivel cadastrado com sucesso.');
    }

    public static function update(Request $request): void
    {
        $rewardId = (int) $request->param('rewardId', 0);
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT * FROM level_rewards WHERE id = :id AND family_id = :fid LIMIT 1');
        $stmt->execute([':id' => $rewardId, ':fid' => $familyId]);
        $existing = $stmt->fetch();

        if (!$existing) {
            Response::error('NOT_FOUND', 'Premio nao encontrado.', 404);
        }

        $title = array_key_exists('title', $request->body)
            ? Validator::cleanString($request->input('title'), 140)
            : (string) $existing['title'];
        $description = array_key_exists('description', $request->body)
            ? ($request->input('description') !== null ? Validator::cleanString($request->input('description'), 500) : null)
            : $existing['description'];
        $levelRequired = array_key_exists('level_required', $request->body)
            ? (int) $request->input('level_required')
            : (int) $existing['level_required'];
        $iconKey = array_key_exists('icon_key', $request->body)
            ? (Validator::cleanString($request->input('icon_key'), 40) ?: 'reward_trophy')
            : (string) $existing['icon_key'];
        $isActive = array_key_exists('is_active', $request->body)
            ? (bool) $request->input('is_active')
            : (bool) $existing['is_active'];

        if (mb_strlen($title, 'UTF-8') < 2 || $levelRequired < 2 || $levelRequired > 100) {
            Response::error('VALIDATION_ERROR', 'Titulo ou nivel invalido.', 422);
        }

        $pdo->prepare(
            'UPDATE level_rewards
             SET title = :title, description = :description, level_required = :level_required,
                 icon_key = :icon_key, is_active = :is_active
             WHERE id = :id AND family_id = :fid'
        )->execute([
            ':title' => $title,
            ':description' => $description !== '' ? $description : null,
            ':level_required' => $levelRequired,
            ':icon_key' => $iconKey,
            ':is_active' => $isActive ? 1 : 0,
            ':id' => $rewardId,
            ':fid' => $familyId,
        ]);

        AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'level_reward_updated', 'level_reward', $rewardId);

        Response::json([
            'id' => $rewardId,
            'level_required' => $levelRequired,
            'title' => $title,
            'description' => $description,
            'icon_key' => $iconKey,
            'is_active' => $isActive,
        ], 200, 'Premio atualizado.');
    }

    public static function deliver(Request $request): void
    {
        $unlockedId = (int) $request->param('unlockedId', 0);
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT cur.*, lr.title AS reward_title
             FROM child_unlocked_rewards cur
             INNER JOIN level_rewards lr ON lr.id = cur.level_reward_id
             WHERE cur.id = :id AND cur.family_id = :fid
             LIMIT 1'
        );
        $stmt->execute([':id' => $unlockedId, ':fid' => $familyId]);
        $row = $stmt->fetch();

        if (!$row) {
            Response::error('NOT_FOUND', 'Premio desbloqueado nao encontrado.', 404);
        }

        if ((string) $row['status'] === 'delivered') {
            Response::error('ALREADY_DELIVERED', 'Este premio ja foi marcado como entregue.', 409);
        }

        $pdo->prepare(
            'UPDATE child_unlocked_rewards
             SET status = "delivered", delivered_at = UTC_TIMESTAMP(), delivered_by = :gid
             WHERE id = :id'
        )->execute([
            ':gid' => $guardianId,
            ':id' => $unlockedId,
        ]);

        AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'reward_delivered', 'child_unlocked_reward', $unlockedId);

        PushService::notifyChild(
            $pdo,
            (int) $row['child_id'],
            'Premio entregue!',
            "Seu premio \"{$row['reward_title']}\" foi marcado como entregue!",
            ['type' => 'reward_delivered', 'unlocked_id' => $unlockedId]
        );

        Response::json([
            'id' => $unlockedId,
            'status' => 'delivered',
        ], 200, 'Premio marcado como entregue.');
    }
}
