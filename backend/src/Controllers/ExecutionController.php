<?php

declare(strict_types=1);

namespace MyKids\Controllers;

use DateTimeImmutable;
use MyKids\Core\AuditLogger;
use MyKids\Core\Database;
use MyKids\Core\Request;
use MyKids\Core\Response;
use MyKids\Core\Validator;
use MyKids\Services\LevelService;
use MyKids\Services\PhotoStorageService;
use MyKids\Services\PushService;
use Throwable;

final class ExecutionController
{
    public static function pendingReview(Request $request): void
    {
        $familyId = (int) $request->auth['family_id'];
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            'SELECT te.id, te.task_template_id, te.child_id, te.scheduled_date, te.status,
                    te.child_note, te.photo_status, te.submitted_at, te.resubmit_count,
                    tt.title AS task_title, tt.description AS task_description, tt.category_icon,
                    tt.coins_reward, tt.xp_reward,
                    c.name AS child_name, c.nickname AS child_nickname, c.avatar_key, c.avatar_photo_path
             FROM task_executions te
             INNER JOIN task_templates tt ON tt.id = te.task_template_id
             INNER JOIN children c ON c.id = te.child_id
             WHERE te.family_id = :family_id
               AND te.status = "in_review"
             ORDER BY te.submitted_at ASC'
        );
        $stmt->execute([':family_id' => $familyId]);

        $items = [];
        foreach ($stmt->fetchAll() as $row) {
            $id = (int) $row['id'];
            $hasPhoto = ((string) $row['photo_status'] === 'stored');
            $items[] = [
                'id' => $id,
                'task_template_id' => (int) $row['task_template_id'],
                'scheduled_date' => (string) $row['scheduled_date'],
                'status' => (string) $row['status'],
                'child_note' => $row['child_note'],
                'photo_status' => (string) $row['photo_status'],
                'has_active_photo' => $hasPhoto,
                'photo_url' => $hasPhoto ? ('/api/v1/executions/' . $id . '/photo') : null,
                'submitted_at' => (string) $row['submitted_at'],
                'resubmit_count' => (int) $row['resubmit_count'],
                'task' => [
                    'title' => (string) $row['task_title'],
                    'description' => $row['task_description'],
                    'category_icon' => (string) $row['category_icon'],
                    'coins_reward' => (int) $row['coins_reward'],
                    'xp_reward' => (int) $row['xp_reward'],
                ],
                'child' => [
                    'id' => (int) $row['child_id'],
                    'name' => (string) $row['child_name'],
                    'nickname' => $row['child_nickname'],
                    'avatar_key' => (string) $row['avatar_key'],
                    'avatar_photo_url' => !empty($row['avatar_photo_path'])
                        ? ('/api/v1/children/' . (int) $row['child_id'] . '/avatar?v=' . substr(md5((string) $row['avatar_photo_path']), 0, 8))
                        : null,
                ],
            ];
        }

        Response::json([
            'count' => count($items),
            'items' => $items,
        ]);
    }

    public static function photo(Request $request): void
    {
        $executionId = (int) $request->param('executionId', 0);
        $auth = $request->auth;
        $familyId = (int) $auth['family_id'];

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT id, family_id, child_id, photo_path, photo_status
             FROM task_executions
             WHERE id = :id AND family_id = :family_id
             LIMIT 1'
        );
        $stmt->execute([':id' => $executionId, ':family_id' => $familyId]);
        $exec = $stmt->fetch();

        if (!$exec) {
            Response::error('NOT_FOUND', 'Execucao de tarefa nao encontrada.', 404);
        }

        if ($auth['actor_type'] === 'child' && (int) $auth['child_id'] !== (int) $exec['child_id']) {
            Response::error('FORBIDDEN', 'Acesso negado a esta imagem.', 403);
        }

        $photoStatus = (string) $exec['photo_status'];
        if ($photoStatus !== 'stored') {
            Response::error(
                'PHOTO_REMOVED',
                'A foto ja foi removida do servidor por politica de privacidade.',
                410,
                ['photo_status' => $photoStatus]
            );
        }

        $file = PhotoStorageService::locatePhoto($exec['photo_path'] !== null ? (string) $exec['photo_path'] : null);
        if ($file === null) {
            Response::error(
                'PHOTO_REMOVED',
                'Arquivo de foto nao encontrado no servidor.',
                410,
                ['photo_status' => 'deleted_expired']
            );
        }

        http_response_code(200);
        header('Content-Type: ' . $file['mime']);
        header('Content-Length: ' . (string) filesize($file['path']));
        header('Cache-Control: private, max-age=300');
        readfile($file['path']);
        exit;
    }

    public static function review(Request $request): void
    {
        $executionId = (int) $request->param('executionId', 0);
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];

        $decision = strtolower(trim((string) $request->input('decision', '')));
        $reviewNote = $request->input('review_note') !== null
            ? Validator::cleanString($request->input('review_note'), 500)
            : null;
        if ($reviewNote === '') {
            $reviewNote = null;
        }
        $allowResubmit = (bool) $request->input('allow_resubmit', false);

        if (!in_array($decision, ['approved', 'rejected'], true)) {
            Response::error('VALIDATION_ERROR', 'Decisao invalida. Use "approved" ou "rejected".', 422);
        }

        $pdo = Database::connection();
        $photoPathToDelete = null;
        $unlockedRewards = [];
        $childId = 0;
        $taskTitle = '';
        $coinsAwarded = 0;
        $xpAwarded = 0;
        $leveledUp = false;
        $newLevel = 1;
        $newCoinsBalance = 0;

        $pdo->beginTransaction();
        try {
            $stmtExec = $pdo->prepare(
                'SELECT te.*, tt.title AS task_title, tt.coins_reward, tt.xp_reward
                 FROM task_executions te
                 INNER JOIN task_templates tt ON tt.id = te.task_template_id
                 WHERE te.id = :id AND te.family_id = :family_id
                 LIMIT 1
                 FOR UPDATE'
            );
            $stmtExec->execute([':id' => $executionId, ':family_id' => $familyId]);
            $exec = $stmtExec->fetch();

            if (!$exec) {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Execucao nao encontrada.', 404);
            }

            if ((string) $exec['status'] !== 'in_review') {
                $pdo->rollBack();
                Response::error('ALREADY_REVIEWED', 'Esta tarefa ja foi avaliada anteriormente.', 409);
            }

            $childId = (int) $exec['child_id'];
            $taskTitle = (string) $exec['task_title'];
            $photoPathToDelete = $exec['photo_path'] !== null ? (string) $exec['photo_path'] : null;
            $newPhotoStatus = $photoPathToDelete !== null ? 'deleted_on_review' : (string) $exec['photo_status'];

            $stmtChild = $pdo->prepare('SELECT * FROM children WHERE id = :id FOR UPDATE');
            $stmtChild->execute([':id' => $childId]);
            $child = $stmtChild->fetch();

            if ($decision === 'approved') {
                $coinsAwarded = (int) $exec['coins_reward'];
                $xpAwarded = (int) $exec['xp_reward'];

                $oldLevel = (int) $child['current_level'];
                $newXpTotal = ((int) $child['xp_total']) + $xpAwarded;
                $levelInfo = LevelService::progress($newXpTotal);
                $newLevel = $levelInfo['level'];
                $leveledUp = $newLevel > $oldLevel;
                $newCoinsBalance = ((int) $child['coins_balance']) + $coinsAwarded;

                // Calculo de streak baseado na data agendada da tarefa aprovada
                $scheduledDate = (string) $exec['scheduled_date'];
                $lastStreakDate = $child['last_streak_date'] !== null ? (string) $child['last_streak_date'] : null;
                $currentStreak = (int) $child['current_streak'];
                $bestStreak = (int) $child['best_streak'];

                if ($lastStreakDate === null) {
                    $currentStreak = 1;
                    $lastStreakDate = $scheduledDate;
                } elseif ($scheduledDate > $lastStreakDate) {
                    $expectedNext = (new DateTimeImmutable($lastStreakDate))->modify('+1 day')->format('Y-m-d');
                    $currentStreak = ($scheduledDate === $expectedNext) ? ($currentStreak + 1) : 1;
                    $lastStreakDate = $scheduledDate;
                }
                if ($currentStreak > $bestStreak) {
                    $bestStreak = $currentStreak;
                }

                $pdo->prepare(
                    'UPDATE children
                     SET xp_total = :xp_total,
                         current_level = :current_level,
                         coins_balance = :coins_balance,
                         current_streak = :current_streak,
                         best_streak = :best_streak,
                         last_streak_date = :last_streak_date
                     WHERE id = :id'
                )->execute([
                    ':xp_total' => $newXpTotal,
                    ':current_level' => $newLevel,
                    ':coins_balance' => $newCoinsBalance,
                    ':current_streak' => $currentStreak,
                    ':best_streak' => $bestStreak,
                    ':last_streak_date' => $lastStreakDate,
                    ':id' => $childId,
                ]);

                if ($coinsAwarded > 0) {
                    $pdo->prepare(
                        'INSERT INTO coin_transactions
                         (family_id, child_id, type, amount, balance_after, reference_type, reference_id, description)
                         VALUES
                         (:family_id, :child_id, "earn_task", :amount, :balance_after, "task_execution", :ref_id, :description)'
                    )->execute([
                        ':family_id' => $familyId,
                        ':child_id' => $childId,
                        ':amount' => $coinsAwarded,
                        ':balance_after' => $newCoinsBalance,
                        ':ref_id' => $executionId,
                        ':description' => 'Tarefa aprovada: ' . $taskTitle,
                    ]);
                }

                // Desbloqueia premios de niveis alcancados
                $stmtRewards = $pdo->prepare(
                    'SELECT lr.id, lr.level_required, lr.title, lr.icon_key
                     FROM level_rewards lr
                     LEFT JOIN child_unlocked_rewards cur
                         ON cur.level_reward_id = lr.id AND cur.child_id = :child_id
                     WHERE lr.family_id = :family_id
                       AND lr.is_active = 1
                       AND (lr.child_id IS NULL OR lr.child_id = :child_id_match)
                       AND lr.level_required <= :new_level
                       AND cur.id IS NULL
                     ORDER BY lr.level_required ASC'
                );
                $stmtRewards->execute([
                    ':child_id' => $childId,
                    ':family_id' => $familyId,
                    ':child_id_match' => $childId,
                    ':new_level' => $newLevel,
                ]);

                $stmtUnlock = $pdo->prepare(
                    'INSERT INTO child_unlocked_rewards (family_id, child_id, level_reward_id, status)
                     VALUES (:family_id, :child_id, :reward_id, "pending_delivery")'
                );
                foreach ($stmtRewards->fetchAll() as $rw) {
                    $stmtUnlock->execute([
                        ':family_id' => $familyId,
                        ':child_id' => $childId,
                        ':reward_id' => (int) $rw['id'],
                    ]);
                    $unlockedRewards[] = [
                        'id' => (int) $pdo->lastInsertId(),
                        'level_reward_id' => (int) $rw['id'],
                        'level_required' => (int) $rw['level_required'],
                        'title' => (string) $rw['title'],
                        'icon_key' => (string) $rw['icon_key'],
                    ];
                }
            }

            // Atualiza execucao e zera caminho da foto (exclusao imediata apos validacao)
            $pdo->prepare(
                'UPDATE task_executions
                 SET status = :status,
                     photo_path = NULL,
                     photo_status = :photo_status,
                     reviewed_by = :reviewed_by,
                     reviewed_at = UTC_TIMESTAMP(),
                     review_note = :review_note,
                     allow_resubmit = :allow_resubmit,
                     coins_awarded = :coins_awarded,
                     xp_awarded = :xp_awarded
                 WHERE id = :id'
            )->execute([
                ':status' => $decision,
                ':photo_status' => $newPhotoStatus,
                ':reviewed_by' => $guardianId,
                ':review_note' => $reviewNote,
                ':allow_resubmit' => ($decision === 'rejected' && $allowResubmit) ? 1 : 0,
                ':coins_awarded' => $coinsAwarded,
                ':xp_awarded' => $xpAwarded,
                ':id' => $executionId,
            ]);

            AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'task_' . $decision, 'task_execution', $executionId, [
                'coins_awarded' => $coinsAwarded,
                'xp_awarded' => $xpAwarded,
                'photo_deleted' => $photoPathToDelete !== null,
            ]);

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        // Exclui o arquivo fisico do servidor imediatamente apos o commit
        $photoDeletedFromDisk = PhotoStorageService::deletePhoto($photoPathToDelete);

        // Notifica a crianca via Expo Push
        if ($decision === 'approved') {
            $body = "Voce ganhou +{$coinsAwarded} coins e +{$xpAwarded} XP em \"{$taskTitle}\"!";
            if ($leveledUp) {
                $body .= " Voce subiu para o Nivel {$newLevel}!";
            }
            PushService::notifyChild($pdo, $childId, 'Missao aprovada!', $body, [
                'type' => 'task_approved',
                'execution_id' => $executionId,
                'leveled_up' => $leveledUp,
            ]);
        } else {
            $body = $reviewNote !== null
                ? "\"{$taskTitle}\": {$reviewNote}"
                : "A tarefa \"{$taskTitle}\" nao foi aprovada.";
            if ($allowResubmit) {
                $body .= ' Voce pode refazer e enviar novamente hoje!';
            }
            PushService::notifyChild($pdo, $childId, 'Missao precisa de ajuste', $body, [
                'type' => 'task_rejected',
                'execution_id' => $executionId,
                'allow_resubmit' => $allowResubmit,
            ]);
        }

        Response::json([
            'execution_id' => $executionId,
            'status' => $decision,
            'photo_deleted' => $photoDeletedFromDisk || $photoPathToDelete === null,
            'photo_status' => $photoPathToDelete !== null ? 'deleted_on_review' : 'none',
            'coins_awarded' => $coinsAwarded,
            'xp_awarded' => $xpAwarded,
            'leveled_up' => $leveledUp,
            'new_level' => $newLevel,
            'new_coins_balance' => $newCoinsBalance,
            'unlocked_rewards' => $unlockedRewards,
        ], 200, $decision === 'approved' ? 'Tarefa aprovada e recompensa creditada!' : 'Tarefa reprovada e foto removida.');
    }
}
