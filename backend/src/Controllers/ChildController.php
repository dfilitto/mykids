<?php

declare(strict_types=1);

namespace MyKids\Controllers;

use MyKids\Core\AuditLogger;
use MyKids\Core\Database;
use MyKids\Core\DateHelper;
use MyKids\Core\Request;
use MyKids\Core\Response;
use MyKids\Core\Validator;
use MyKids\Services\LevelService;
use MyKids\Services\PhotoStorageService;
use PDO;

final class ChildController
{
    public static function index(Request $request): void
    {
        $familyId = (int) $request->auth['family_id'];
        $timezone = (string) $request->auth['timezone'];
        $today = DateHelper::todayInTimezone($timezone);

        $pdo = Database::connection();

        $stmtFam = $pdo->prepare('SELECT coins_per_brl FROM families WHERE id = :id LIMIT 1');
        $stmtFam->execute([':id' => $familyId]);
        $coinsPerBrl = (int) ($stmtFam->fetchColumn() ?: 10);

        $stmt = $pdo->prepare(
            'SELECT c.*,
                    (SELECT COUNT(*) FROM task_executions te
                     WHERE te.child_id = c.id AND te.status = "in_review") AS pending_reviews_count,
                    (SELECT COUNT(*) FROM task_executions te
                     WHERE te.child_id = c.id AND te.scheduled_date = :today AND te.status = "approved") AS approved_today_count
             FROM children c
             WHERE c.family_id = :family_id
             ORDER BY c.is_active DESC, c.id ASC'
        );
        $stmt->execute([
            ':family_id' => $familyId,
            ':today' => $today,
        ]);

        $children = [];
        foreach ($stmt->fetchAll() as $row) {
            $profile = AuthController::formatChildProfile($row, $coinsPerBrl);
            $profile['access_code'] = (string) $row['access_code'];
            $profile['pending_reviews_count'] = (int) $row['pending_reviews_count'];
            $profile['approved_today_count'] = (int) $row['approved_today_count'];
            $children[] = $profile;
        }

        Response::json([
            'today' => $today,
            'children' => $children,
        ]);
    }

    public static function store(Request $request): void
    {
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];

        $name = Validator::cleanString($request->input('name', ''), 120);
        $nickname = $request->input('nickname') !== null ? Validator::cleanString($request->input('nickname'), 60) : null;
        $birthDate = $request->input('birth_date') !== null && trim((string) $request->input('birth_date')) !== ''
            ? trim((string) $request->input('birth_date'))
            : null;
        $avatarKey = Validator::cleanString($request->input('avatar_key', 'avatar_astronaut'), 40);

        $errors = [];
        if (mb_strlen($name, 'UTF-8') < 2) {
            $errors['name'] = 'Informe o nome da crianca (minimo 2 caracteres).';
        }
        if ($birthDate !== null && !Validator::isValidDate($birthDate)) {
            $errors['birth_date'] = 'Data de nascimento invalida. Use o formato YYYY-MM-DD.';
        }
        if ($avatarKey === '') {
            $avatarKey = 'avatar_astronaut';
        }

        if ($errors !== []) {
            Response::error('VALIDATION_ERROR', 'Dados invalidos ao cadastrar crianca.', 422, $errors);
        }

        $pdo = Database::connection();
        $accessCode = self::generateUniqueAccessCode($pdo);

        $stmt = $pdo->prepare(
            'INSERT INTO children (family_id, name, nickname, birth_date, avatar_key, access_code)
             VALUES (:family_id, :name, :nickname, :birth_date, :avatar_key, :access_code)'
        );
        $stmt->execute([
            ':family_id' => $familyId,
            ':name' => $name,
            ':nickname' => $nickname !== '' ? $nickname : null,
            ':birth_date' => $birthDate,
            ':avatar_key' => $avatarKey,
            ':access_code' => $accessCode,
        ]);

        $childId = (int) $pdo->lastInsertId();
        AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'child_created', 'child', $childId);

        $stmtChild = $pdo->prepare('SELECT * FROM children WHERE id = :id LIMIT 1');
        $stmtChild->execute([':id' => $childId]);
        $child = $stmtChild->fetch();

        $stmtFam = $pdo->prepare('SELECT coins_per_brl FROM families WHERE id = :id LIMIT 1');
        $stmtFam->execute([':id' => $familyId]);
        $coinsPerBrl = (int) ($stmtFam->fetchColumn() ?: 10);

        $profile = AuthController::formatChildProfile($child, $coinsPerBrl);
        $profile['access_code'] = (string) $child['access_code'];

        Response::json($profile, 201, 'Crianca cadastrada com sucesso.');
    }

    public static function update(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];

        $pdo = Database::connection();
        $existing = self::findChildInFamily($pdo, $childId, $familyId);
        if (!$existing) {
            Response::error('NOT_FOUND', 'Crianca nao encontrada nesta familia.', 404);
        }

        $fields = [];
        $params = [':id' => $childId, ':family_id' => $familyId];
        $errors = [];

        if (array_key_exists('name', $request->body)) {
            $name = Validator::cleanString($request->input('name'), 120);
            if (mb_strlen($name, 'UTF-8') < 2) {
                $errors['name'] = 'Informe um nome com ao menos 2 caracteres.';
            } else {
                $fields[] = 'name = :name';
                $params[':name'] = $name;
            }
        }

        if (array_key_exists('nickname', $request->body)) {
            $nickname = $request->input('nickname') !== null ? Validator::cleanString($request->input('nickname'), 60) : null;
            $fields[] = 'nickname = :nickname';
            $params[':nickname'] = ($nickname !== null && $nickname !== '') ? $nickname : null;
        }

        if (array_key_exists('birth_date', $request->body)) {
            $birthDate = $request->input('birth_date');
            if ($birthDate === null || trim((string) $birthDate) === '') {
                $fields[] = 'birth_date = NULL';
            } elseif (!Validator::isValidDate(trim((string) $birthDate))) {
                $errors['birth_date'] = 'Data de nascimento invalida (use YYYY-MM-DD).';
            } else {
                $fields[] = 'birth_date = :birth_date';
                $params[':birth_date'] = trim((string) $birthDate);
            }
        }

        if (array_key_exists('avatar_key', $request->body)) {
            $avatarKey = Validator::cleanString($request->input('avatar_key'), 40);
            if ($avatarKey !== '') {
                $fields[] = 'avatar_key = :avatar_key';
                $params[':avatar_key'] = $avatarKey;
            }
        }

        $oldPhotoToDelete = null;
        if (!empty($request->body['clear_photo'])) {
            $fields[] = 'avatar_photo_path = NULL';
            if (!empty($existing['avatar_photo_path'])) {
                $oldPhotoToDelete = (string) $existing['avatar_photo_path'];
            }
        }

        if (array_key_exists('is_active', $request->body)) {
            $fields[] = 'is_active = :is_active';
            $params[':is_active'] = (int) (bool) $request->input('is_active');
        }

        if ($errors !== []) {
            Response::error('VALIDATION_ERROR', 'Dados invalidos ao atualizar crianca.', 422, $errors);
        }

        if ($fields === []) {
            Response::error('NO_CHANGES', 'Nenhum campo informado para atualizacao.', 400);
        }

        $sql = 'UPDATE children SET ' . implode(', ', $fields) . ' WHERE id = :id AND family_id = :family_id';
        $pdo->prepare($sql)->execute($params);

        if ($oldPhotoToDelete !== null) {
            PhotoStorageService::deletePhoto($oldPhotoToDelete);
        }

        AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'child_updated', 'child', $childId);

        $updated = self::findChildInFamily($pdo, $childId, $familyId);
        $stmtFam = $pdo->prepare('SELECT coins_per_brl FROM families WHERE id = :id LIMIT 1');
        $stmtFam->execute([':id' => $familyId]);
        $coinsPerBrl = (int) ($stmtFam->fetchColumn() ?: 10);

        $profile = AuthController::formatChildProfile($updated, $coinsPerBrl);
        $profile['access_code'] = (string) $updated['access_code'];

        Response::json($profile, 200, 'Perfil da crianca atualizado.');
    }

    public static function regenerateCode(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];

        $pdo = Database::connection();
        $existing = self::findChildInFamily($pdo, $childId, $familyId);
        if (!$existing) {
            Response::error('NOT_FOUND', 'Crianca nao encontrada nesta familia.', 404);
        }

        $newCode = self::generateUniqueAccessCode($pdo);
        $pdo->prepare(
            'UPDATE children
             SET access_code = :code, code_version = code_version + 1
             WHERE id = :id AND family_id = :family_id'
        )->execute([
            ':code' => $newCode,
            ':id' => $childId,
            ':family_id' => $familyId,
        ]);

        AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'child_access_code_regenerated', 'child', $childId);

        Response::json([
            'child_id' => $childId,
            'access_code' => $newCode,
            'code_version' => ((int) $existing['code_version']) + 1,
        ], 200, 'Novo codigo de acesso gerado. Sessoes antigas da crianca foram encerradas.');
    }

    public static function dashboard(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $auth = $request->auth;
        $familyId = (int) $auth['family_id'];

        if ($auth['actor_type'] === 'child' && (int) $auth['child_id'] !== $childId) {
            Response::error('FORBIDDEN', 'Voce so pode visualizar o seu proprio painel.', 403);
        }

        $pdo = Database::connection();
        $child = self::findChildInFamily($pdo, $childId, $familyId);
        if (!$child) {
            Response::error('NOT_FOUND', 'Crianca nao encontrada.', 404);
        }

        $stmtFam = $pdo->prepare('SELECT timezone, currency_code, coins_per_brl, min_redemption_coins FROM families WHERE id = :id LIMIT 1');
        $stmtFam->execute([':id' => $familyId]);
        $family = $stmtFam->fetch();
        $timezone = (string) $family['timezone'];
        $coinsPerBrl = (int) $family['coins_per_brl'];
        $today = DateHelper::todayInTimezone($timezone);

        // Proximo premio de nivel ainda nao alcancado
        $levelInfo = LevelService::progress((int) $child['xp_total']);
        $stmtNextReward = $pdo->prepare(
            'SELECT id, level_required, title, description, icon_key
             FROM level_rewards
             WHERE family_id = :family_id
               AND is_active = 1
               AND (child_id IS NULL OR child_id = :child_id)
               AND level_required > :current_level
             ORDER BY level_required ASC
             LIMIT 1'
        );
        $stmtNextReward->execute([
            ':family_id' => $familyId,
            ':child_id' => $childId,
            ':current_level' => $levelInfo['level'],
        ]);
        $nextReward = $stmtNextReward->fetch() ?: null;

        // Premios ja desbloqueados e pendentes de entrega
        $stmtPendingRewards = $pdo->prepare(
            'SELECT COUNT(*) FROM child_unlocked_rewards WHERE child_id = :child_id AND status = "pending_delivery"'
        );
        $stmtPendingRewards->execute([':child_id' => $childId]);
        $pendingRewardsCount = (int) $stmtPendingRewards->fetchColumn();

        // Resumo de execucoes de hoje
        $stmtTodayStats = $pdo->prepare(
            'SELECT status, COUNT(*) AS qty
             FROM task_executions
             WHERE child_id = :child_id AND scheduled_date = :today
             GROUP BY status'
        );
        $stmtTodayStats->execute([':child_id' => $childId, ':today' => $today]);
        $todayStats = ['in_review' => 0, 'approved' => 0, 'rejected' => 0];
        foreach ($stmtTodayStats->fetchAll() as $s) {
            $todayStats[(string) $s['status']] = (int) $s['qty'];
        }

        // Metas ativas do cofrinho
        $stmtGoals = $pdo->prepare(
            'SELECT COUNT(*) AS active_count, COALESCE(SUM(saved_coins), 0) AS total_saved
             FROM savings_goals
             WHERE child_id = :child_id AND status = "active"'
        );
        $stmtGoals->execute([':child_id' => $childId]);
        $goalsSummary = $stmtGoals->fetch();

        // Resgates pendentes
        $stmtRedemptions = $pdo->prepare(
            'SELECT COUNT(*) FROM redemption_requests WHERE child_id = :child_id AND status IN ("pending", "approved")'
        );
        $stmtRedemptions->execute([':child_id' => $childId]);
        $pendingRedemptions = (int) $stmtRedemptions->fetchColumn();

        $profile = AuthController::formatChildProfile($child, $coinsPerBrl);
        if ($auth['actor_type'] === 'guardian') {
            $profile['access_code'] = (string) $child['access_code'];
        }

        Response::json([
            'today' => $today,
            'child' => $profile,
            'finance' => [
                'currency_code' => (string) $family['currency_code'],
                'coins_per_brl' => $coinsPerBrl,
                'min_redemption_coins' => (int) $family['min_redemption_coins'],
                'can_request_redemption' => ((int) $child['coins_balance']) >= ((int) $family['min_redemption_coins']),
                'active_goals_count' => (int) ($goalsSummary['active_count'] ?? 0),
                'goals_saved_coins' => (int) ($goalsSummary['total_saved'] ?? 0),
                'pending_redemptions_count' => $pendingRedemptions,
            ],
            'gamification' => [
                'next_reward' => $nextReward,
                'pending_delivery_rewards_count' => $pendingRewardsCount,
            ],
            'today_summary' => $todayStats,
        ]);
    }

    /**
     * @return array<string, mixed>|null
     */
    private static function findChildInFamily(PDO $pdo, int $childId, int $familyId): ?array
    {
        $stmt = $pdo->prepare('SELECT * FROM children WHERE id = :id AND family_id = :family_id LIMIT 1');
        $stmt->execute([':id' => $childId, ':family_id' => $familyId]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    private static function generateUniqueAccessCode(PDO $pdo): string
    {
        // Alfabeto sem caracteres ambiguos (0/O, 1/I) para facilitar digitacao por criancas
        $chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
        $max = strlen($chars) - 1;

        for ($attempt = 0; $attempt < 20; $attempt++) {
            $part = '';
            for ($i = 0; $i < 6; $i++) {
                $part .= $chars[random_int(0, $max)];
            }
            $code = 'MK-' . $part;

            $stmt = $pdo->prepare('SELECT id FROM children WHERE access_code = :code LIMIT 1');
            $stmt->execute([':code' => $code]);
            if (!$stmt->fetch()) {
                return $code;
            }
        }

        return 'MK-' . strtoupper(bin2hex(random_bytes(3)));
    }
}
