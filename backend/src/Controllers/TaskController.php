<?php

declare(strict_types=1);

namespace MyKids\Controllers;

use DateTimeImmutable;
use MyKids\Core\AuditLogger;
use MyKids\Core\Database;
use MyKids\Core\DateHelper;
use MyKids\Core\Request;
use MyKids\Core\Response;
use MyKids\Core\Validator;
use MyKids\Services\PhotoStorageService;
use MyKids\Services\PushService;
use MyKids\Services\ScheduleService;
use PDO;
use RuntimeException;
use Throwable;

final class TaskController
{
    public static function listPresets(Request $request): void
    {
        $familyId = (int) $request->auth['family_id'];
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            'SELECT tp.*,
                    EXISTS(
                        SELECT 1 FROM task_templates tt
                        WHERE tt.family_id = :family_id
                          AND tt.is_active = 1
                          AND (tt.preset_id = tp.id OR LOWER(tt.title) = LOWER(tp.title))
                    ) AS already_active
             FROM task_presets tp
             WHERE tp.is_active = 1
             ORDER BY tp.sort_order ASC, tp.id ASC'
        );
        $stmt->execute([':family_id' => $familyId]);

        $presets = [];
        foreach ($stmt->fetchAll() as $row) {
            $days = [];
            if ($row['recurrence_days'] !== null && trim((string) $row['recurrence_days']) !== '') {
                $days = array_map('intval', explode(',', (string) $row['recurrence_days']));
            }
            $presets[] = [
                'id' => (int) $row['id'],
                'category' => (string) $row['category'],
                'age_range' => (string) $row['age_range'],
                'title' => (string) $row['title'],
                'description' => $row['description'] !== null ? (string) $row['description'] : null,
                'category_icon' => (string) $row['category_icon'],
                'coins_reward' => (int) $row['coins_reward'],
                'xp_reward' => (int) $row['xp_reward'],
                'requires_photo' => (bool) $row['requires_photo'],
                'recurrence_type' => (string) $row['recurrence_type'],
                'recurrence_days' => $days,
                'already_active' => (bool) $row['already_active'],
            ];
        }

        Response::json(['presets' => $presets]);
    }

    public static function createFromPresets(Request $request): void
    {
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];
        $timezone = (string) $request->auth['timezone'];
        $today = DateHelper::todayInTimezone($timezone);

        $rawPresetIds = $request->input('preset_ids', []);
        $rawChildIds = $request->input('child_ids', []);

        if (!is_array($rawPresetIds) || $rawPresetIds === []) {
            Response::error('VALIDATION_ERROR', 'Selecione pelo menos um modelo de tarefa.', 422);
        }

        $presetIds = array_values(array_unique(array_filter(array_map('intval', $rawPresetIds), static fn(int $id): bool => $id > 0)));
        $pdo = Database::connection();

        $childIds = self::validateFamilyChildIds($pdo, $familyId, is_array($rawChildIds) ? $rawChildIds : []);
        if ($childIds === []) {
            Response::error('VALIDATION_ERROR', 'Selecione pelo menos uma crianca valida da familia.', 422);
        }

        $placeholders = implode(',', array_fill(0, count($presetIds), '?'));
        $stmtPresets = $pdo->prepare("SELECT * FROM task_presets WHERE is_active = 1 AND id IN ({$placeholders}) ORDER BY sort_order ASC");
        $stmtPresets->execute($presetIds);
        $presets = $stmtPresets->fetchAll();

        if ($presets === []) {
            Response::error('NOT_FOUND', 'Modelos selecionados nao encontrados.', 404);
        }

        $createdCount = 0;
        $pdo->beginTransaction();
        try {
            $stmtIns = $pdo->prepare(
                'INSERT INTO task_templates
                 (family_id, created_by, preset_id, title, description, category_icon, coins_reward, xp_reward,
                  requires_photo, recurrence_type, recurrence_days, start_date, end_date, is_active)
                 VALUES
                 (:family_id, :created_by, :preset_id, :title, :description, :category_icon, :coins_reward, :xp_reward,
                  :requires_photo, :recurrence_type, :recurrence_days, :start_date, NULL, 1)'
            );
            $stmtAssign = $pdo->prepare(
                'INSERT INTO task_assignments (task_template_id, child_id, is_active) VALUES (:tid, :cid, 1)'
            );

            foreach ($presets as $p) {
                $stmtIns->execute([
                    ':family_id' => $familyId,
                    ':created_by' => $guardianId,
                    ':preset_id' => (int) $p['id'],
                    ':title' => (string) $p['title'],
                    ':description' => $p['description'],
                    ':category_icon' => (string) $p['category_icon'],
                    ':coins_reward' => (int) $p['coins_reward'],
                    ':xp_reward' => (int) $p['xp_reward'],
                    ':requires_photo' => (int) $p['requires_photo'],
                    ':recurrence_type' => (string) $p['recurrence_type'],
                    ':recurrence_days' => $p['recurrence_days'],
                    ':start_date' => $today,
                ]);
                $taskId = (int) $pdo->lastInsertId();
                foreach ($childIds as $cid) {
                    $stmtAssign->execute([':tid' => $taskId, ':cid' => $cid]);
                }
                $createdCount++;
            }

            AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'tasks_created_from_presets', 'task_template', null, [
                'preset_ids' => $presetIds,
                'child_ids' => $childIds,
                'created_count' => $createdCount,
            ]);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        Response::json([
            'created_count' => $createdCount,
        ], 201, "{$createdCount} tarefa(s) ativada(s) com sucesso!");
    }

    public static function index(Request $request): void
    {
        $familyId = (int) $request->auth['family_id'];
        $includeInactive = isset($request->query['include_inactive']) && $request->query['include_inactive'] === '1';

        $pdo = Database::connection();
        $sql = 'SELECT * FROM task_templates WHERE family_id = :family_id';
        if (!$includeInactive) {
            $sql .= ' AND is_active = 1';
        }
        $sql .= ' ORDER BY is_active DESC, id DESC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute([':family_id' => $familyId]);
        $templates = $stmt->fetchAll();

        $templateIds = array_map(static fn(array $t): int => (int) $t['id'], $templates);
        $assignmentsByTpl = self::fetchAssignmentsMap($pdo, $templateIds);

        $result = [];
        foreach ($templates as $tpl) {
            $tid = (int) $tpl['id'];
            $result[] = self::formatTemplate($tpl, $assignmentsByTpl[$tid] ?? []);
        }

        Response::json(['tasks' => $result]);
    }

    public static function store(Request $request): void
    {
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];
        $timezone = (string) $request->auth['timezone'];

        $validated = self::validateTemplatePayload($request, $timezone, true);
        $pdo = Database::connection();

        $childIds = self::validateFamilyChildIds($pdo, $familyId, $validated['child_ids']);
        if ($childIds === []) {
            Response::error('VALIDATION_ERROR', 'Selecione pelo menos uma crianca valida da familia.', 422, ['child_ids' => 'Obrigatorio']);
        }

        $presetIdRaw = $request->input('preset_id');
        $presetId = ($presetIdRaw !== null && (int) $presetIdRaw > 0) ? (int) $presetIdRaw : null;

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO task_templates
                 (family_id, created_by, preset_id, title, description, category_icon, coins_reward, xp_reward,
                  requires_photo, recurrence_type, recurrence_days, start_date, end_date, is_active)
                 VALUES
                 (:family_id, :created_by, :preset_id, :title, :description, :category_icon, :coins_reward, :xp_reward,
                  :requires_photo, :recurrence_type, :recurrence_days, :start_date, :end_date, 1)'
            );
            $stmt->execute([
                ':family_id' => $familyId,
                ':created_by' => $guardianId,
                ':preset_id' => $presetId,
                ':title' => $validated['title'],
                ':description' => $validated['description'],
                ':category_icon' => $validated['category_icon'],
                ':coins_reward' => $validated['coins_reward'],
                ':xp_reward' => $validated['xp_reward'],
                ':requires_photo' => $validated['requires_photo'] ? 1 : 0,
                ':recurrence_type' => $validated['recurrence_type'],
                ':recurrence_days' => $validated['recurrence_days'],
                ':start_date' => $validated['start_date'],
                ':end_date' => $validated['end_date'],
            ]);

            $taskId = (int) $pdo->lastInsertId();

            $stmtAssign = $pdo->prepare(
                'INSERT INTO task_assignments (task_template_id, child_id, is_active) VALUES (:tid, :cid, 1)'
            );
            foreach ($childIds as $cid) {
                $stmtAssign->execute([':tid' => $taskId, ':cid' => $cid]);
            }

            AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'task_created', 'task_template', $taskId, ['child_ids' => $childIds]);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        $stmtFetch = $pdo->prepare('SELECT * FROM task_templates WHERE id = :id LIMIT 1');
        $stmtFetch->execute([':id' => $taskId]);
        $tpl = $stmtFetch->fetch();

        Response::json(self::formatTemplate($tpl, $childIds), 201, 'Tarefa criada com sucesso.');
    }

    public static function update(Request $request): void
    {
        $taskId = (int) $request->param('taskId', 0);
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];
        $timezone = (string) $request->auth['timezone'];

        $pdo = Database::connection();
        $stmtFind = $pdo->prepare('SELECT * FROM task_templates WHERE id = :id AND family_id = :family_id LIMIT 1');
        $stmtFind->execute([':id' => $taskId, ':family_id' => $familyId]);
        $existing = $stmtFind->fetch();

        if (!$existing) {
            Response::error('NOT_FOUND', 'Tarefa nao encontrada.', 404);
        }

        $validated = self::validateTemplatePayload($request, $timezone, false, $existing);

        $newChildIds = null;
        if (array_key_exists('child_ids', $request->body)) {
            $newChildIds = self::validateFamilyChildIds($pdo, $familyId, $validated['child_ids']);
            if ($newChildIds === []) {
                Response::error('VALIDATION_ERROR', 'Selecione pelo menos uma crianca valida da familia.', 422);
            }
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'UPDATE task_templates
                 SET title = :title,
                     description = :description,
                     category_icon = :category_icon,
                     coins_reward = :coins_reward,
                     xp_reward = :xp_reward,
                     requires_photo = :requires_photo,
                     recurrence_type = :recurrence_type,
                     recurrence_days = :recurrence_days,
                     start_date = :start_date,
                     end_date = :end_date,
                     is_active = :is_active
                 WHERE id = :id AND family_id = :family_id'
            );
            $stmt->execute([
                ':title' => $validated['title'],
                ':description' => $validated['description'],
                ':category_icon' => $validated['category_icon'],
                ':coins_reward' => $validated['coins_reward'],
                ':xp_reward' => $validated['xp_reward'],
                ':requires_photo' => $validated['requires_photo'] ? 1 : 0,
                ':recurrence_type' => $validated['recurrence_type'],
                ':recurrence_days' => $validated['recurrence_days'],
                ':start_date' => $validated['start_date'],
                ':end_date' => $validated['end_date'],
                ':is_active' => $validated['is_active'] ? 1 : 0,
                ':id' => $taskId,
                ':family_id' => $familyId,
            ]);

            if ($newChildIds !== null) {
                $pdo->prepare('UPDATE task_assignments SET is_active = 0 WHERE task_template_id = :tid')
                    ->execute([':tid' => $taskId]);

                $stmtUpsert = $pdo->prepare(
                    'INSERT INTO task_assignments (task_template_id, child_id, is_active)
                     VALUES (:tid, :cid, 1)
                     ON DUPLICATE KEY UPDATE is_active = 1'
                );
                foreach ($newChildIds as $cid) {
                    $stmtUpsert->execute([':tid' => $taskId, ':cid' => $cid]);
                }
            }

            AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'task_updated', 'task_template', $taskId);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        $stmtFetch = $pdo->prepare('SELECT * FROM task_templates WHERE id = :id LIMIT 1');
        $stmtFetch->execute([':id' => $taskId]);
        $updated = $stmtFetch->fetch();
        $assignedMap = self::fetchAssignmentsMap($pdo, [$taskId]);

        Response::json(self::formatTemplate($updated, $assignedMap[$taskId] ?? []), 200, 'Tarefa atualizada com sucesso.');
    }

    public static function destroy(Request $request): void
    {
        $taskId = (int) $request->param('taskId', 0);
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];

        $pdo = Database::connection();
        $stmt = $pdo->prepare('UPDATE task_templates SET is_active = 0 WHERE id = :id AND family_id = :family_id');
        $stmt->execute([':id' => $taskId, ':family_id' => $familyId]);

        if ($stmt->rowCount() === 0) {
            Response::error('NOT_FOUND', 'Tarefa nao encontrada.', 404);
        }

        AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'task_archived', 'task_template', $taskId);

        Response::json(['id' => $taskId, 'is_active' => false], 200, 'Tarefa arquivada com sucesso.');
    }

    public static function childSchedule(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $auth = $request->auth;
        $familyId = (int) $auth['family_id'];
        $timezone = (string) $auth['timezone'];

        if ($auth['actor_type'] === 'child' && (int) $auth['child_id'] !== $childId) {
            Response::error('FORBIDDEN', 'Voce so pode consultar a sua propria agenda.', 403);
        }

        $pdo = Database::connection();
        $stmtChild = $pdo->prepare('SELECT id, name, nickname FROM children WHERE id = :id AND family_id = :family_id LIMIT 1');
        $stmtChild->execute([':id' => $childId, ':family_id' => $familyId]);
        if (!$stmtChild->fetch()) {
            Response::error('NOT_FOUND', 'Crianca nao encontrada.', 404);
        }

        $today = DateHelper::todayInTimezone($timezone);

        $dateParam = isset($request->query['date']) ? trim((string) $request->query['date']) : '';
        $weekStartParam = isset($request->query['week_start']) ? trim((string) $request->query['week_start']) : '';

        if ($dateParam !== '') {
            if (!Validator::isValidDate($dateParam)) {
                Response::error('VALIDATION_ERROR', 'Parametro date invalido (use YYYY-MM-DD).', 422);
            }
            $startDate = $dateParam;
            $endDate = $dateParam;
        } else {
            if ($weekStartParam !== '') {
                if (!Validator::isValidDate($weekStartParam)) {
                    Response::error('VALIDATION_ERROR', 'Parametro week_start invalido (use YYYY-MM-DD).', 422);
                }
                $startDate = $weekStartParam;
            } else {
                $startDate = ScheduleService::weekStartMonday($today);
            }
            $endDate = (new DateTimeImmutable($startDate))->modify('+6 days')->format('Y-m-d');
        }

        $schedule = ScheduleService::buildRangeSchedule($pdo, $familyId, $childId, $timezone, $startDate, $endDate);

        // Atalho conveniente com as tarefas de hoje caso o periodo contenha hoje
        $todayTasks = [];
        foreach ($schedule['days'] as $day) {
            if ($day['is_today']) {
                $todayTasks = $day['tasks'];
                break;
            }
        }
        $schedule['today_tasks'] = $todayTasks;

        Response::json($schedule);
    }

    public static function submit(Request $request): void
    {
        $taskId = (int) $request->param('taskId', 0);
        $auth = $request->auth;

        if (($auth['actor_type'] ?? '') !== 'child') {
            Response::error('FORBIDDEN', 'Apenas a crianca pode enviar uma tarefa concluida.', 403);
        }

        $childId = (int) $auth['child_id'];
        $familyId = (int) $auth['family_id'];
        $timezone = (string) $auth['timezone'];
        $today = DateHelper::todayInTimezone($timezone);

        // Se o cliente mandar scheduled_date, valida explicitamente contra a data oficial do servidor
        $requestedDate = trim((string) $request->input('scheduled_date', ''));
        if ($requestedDate !== '' && $requestedDate !== $today) {
            Response::error(
                'TASK_NOT_TODAY',
                'Voce so pode enviar tarefas do dia de hoje. Tarefas passadas ou futuras estao bloqueadas.',
                403
            );
        }

        $pdo = Database::connection();

        // Verifica template ativo + atribuicao ativa para esta crianca
        $stmtTpl = $pdo->prepare(
            'SELECT tt.*, c.name AS child_name, c.nickname AS child_nickname
             FROM task_templates tt
             INNER JOIN task_assignments ta
                 ON ta.task_template_id = tt.id
                AND ta.child_id = :child_id
                AND ta.is_active = 1
             INNER JOIN children c ON c.id = ta.child_id
             WHERE tt.id = :task_id
               AND tt.family_id = :family_id
               AND tt.is_active = 1
             LIMIT 1'
        );
        $stmtTpl->execute([
            ':child_id' => $childId,
            ':task_id' => $taskId,
            ':family_id' => $familyId,
        ]);
        $tpl = $stmtTpl->fetch();

        if (!$tpl) {
            Response::error('NOT_FOUND', 'Tarefa nao encontrada ou nao atribuida para voce.', 404);
        }

        if (!ScheduleService::templateAppliesOnDate($tpl, $today)) {
            Response::error('TASK_NOT_SCHEDULED_TODAY', 'Esta tarefa nao esta agendada para o dia de hoje.', 403);
        }

        $stmtExisting = $pdo->prepare(
            'SELECT * FROM task_executions
             WHERE task_template_id = :tid AND child_id = :cid AND scheduled_date = :today
             LIMIT 1'
        );
        $stmtExisting->execute([
            ':tid' => $taskId,
            ':cid' => $childId,
            ':today' => $today,
        ]);
        $existingExec = $stmtExisting->fetch();

        if ($existingExec) {
            $status = (string) $existingExec['status'];
            if ($status === 'in_review') {
                Response::error('TASK_ALREADY_IN_REVIEW', 'Esta tarefa ja foi enviada e esta aguardando aprovacao.', 409);
            }
            if ($status === 'approved') {
                Response::error('TASK_ALREADY_APPROVED', 'Esta tarefa ja foi aprovada hoje!', 409);
            }
            if ($status === 'rejected' && !(bool) $existingExec['allow_resubmit']) {
                Response::error('RESUBMIT_NOT_ALLOWED', 'O responsavel nao liberou reenvio para esta tarefa hoje.', 403);
            }
        }

        $requiresPhoto = (bool) $tpl['requires_photo'];
        $hasPhotoFile = isset($_FILES['photo']) && is_array($_FILES['photo']) && (int) ($_FILES['photo']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE;
        $photoBase64 = is_string($request->input('photo_base64')) ? trim((string) $request->input('photo_base64')) : '';
        $hasPhoto = $hasPhotoFile || $photoBase64 !== '';

        if ($requiresPhoto && !$hasPhoto) {
            Response::error('PHOTO_REQUIRED', 'Tire ou envie uma foto comprovando a tarefa realizada.', 422);
        }

        $storedPhoto = null;
        if ($hasPhotoFile) {
            try {
                $storedPhoto = PhotoStorageService::storeUploadedPhoto($_FILES['photo'], $familyId);
            } catch (RuntimeException $e) {
                Response::error('INVALID_PHOTO', $e->getMessage(), 422);
            }
        } elseif ($photoBase64 !== '') {
            try {
                $storedPhoto = PhotoStorageService::storeBase64TaskPhoto($photoBase64, $familyId);
            } catch (RuntimeException $e) {
                Response::error('INVALID_PHOTO', $e->getMessage(), 422);
            }
        }

        $childNote = $request->input('child_note') !== null
            ? Validator::cleanString($request->input('child_note'), 500)
            : null;
        if ($childNote === '') {
            $childNote = null;
        }

        $oldPhotoToDelete = null;

        $pdo->beginTransaction();
        try {
            if ($existingExec) {
                $oldPhotoToDelete = $existingExec['photo_path'] !== null ? (string) $existingExec['photo_path'] : null;
                $executionId = (int) $existingExec['id'];

                $stmtUpd = $pdo->prepare(
                    'UPDATE task_executions
                     SET status = "in_review",
                         child_note = :child_note,
                         photo_path = :photo_path,
                         photo_status = :photo_status,
                         photo_uploaded_at = :photo_uploaded_at,
                         submitted_at = UTC_TIMESTAMP(),
                         reviewed_by = NULL,
                         reviewed_at = NULL,
                         review_note = NULL,
                         allow_resubmit = 0,
                         resubmit_count = resubmit_count + 1
                     WHERE id = :id'
                );
                $stmtUpd->execute([
                    ':child_note' => $childNote,
                    ':photo_path' => $storedPhoto !== null ? $storedPhoto['relative_path'] : null,
                    ':photo_status' => $storedPhoto !== null ? 'stored' : 'none',
                    ':photo_uploaded_at' => $storedPhoto !== null ? gmdate('Y-m-d H:i:s') : null,
                    ':id' => $executionId,
                ]);
            } else {
                $stmtIns = $pdo->prepare(
                    'INSERT INTO task_executions
                     (family_id, task_template_id, child_id, scheduled_date, status, child_note,
                      photo_path, photo_status, photo_uploaded_at, submitted_at)
                     VALUES
                     (:family_id, :tid, :cid, :today, "in_review", :child_note,
                      :photo_path, :photo_status, :photo_uploaded_at, UTC_TIMESTAMP())'
                );
                $stmtIns->execute([
                    ':family_id' => $familyId,
                    ':tid' => $taskId,
                    ':cid' => $childId,
                    ':today' => $today,
                    ':child_note' => $childNote,
                    ':photo_path' => $storedPhoto !== null ? $storedPhoto['relative_path'] : null,
                    ':photo_status' => $storedPhoto !== null ? 'stored' : 'none',
                    ':photo_uploaded_at' => $storedPhoto !== null ? gmdate('Y-m-d H:i:s') : null,
                ]);
                $executionId = (int) $pdo->lastInsertId();
            }

            AuditLogger::log($pdo, $familyId, 'child', $childId, 'task_submitted', 'task_execution', $executionId, ['task_template_id' => $taskId]);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if ($storedPhoto !== null) {
                PhotoStorageService::deletePhoto($storedPhoto['relative_path']);
            }
            throw $e;
        }

        if ($oldPhotoToDelete !== null) {
            PhotoStorageService::deletePhoto($oldPhotoToDelete);
        }

        $displayName = $tpl['child_nickname'] ?: $tpl['child_name'];
        PushService::notifyFamilyGuardians(
            $pdo,
            $familyId,
            'Tarefa pronta para aprovacao!',
            "{$displayName} enviou \"{$tpl['title']}\" para sua validacao.",
            ['type' => 'task_submitted', 'execution_id' => $executionId, 'child_id' => $childId]
        );

        Response::json([
            'execution_id' => $executionId,
            'task_template_id' => $taskId,
            'scheduled_date' => $today,
            'status' => 'in_review',
            'photo_status' => $storedPhoto !== null ? 'stored' : 'none',
            'photo_url' => $storedPhoto !== null ? ('/api/v1/executions/' . $executionId . '/photo') : null,
            'child_note' => $childNote,
        ], 201, 'Tarefa enviada! Agora e so aguardar o responsavel aprovar.');
    }

    /**
     * @param array<string, mixed>|null $existing
     * @return array<string, mixed>
     */
    private static function validateTemplatePayload(Request $request, string $timezone, bool $isCreate, ?array $existing = null): array
    {
        $title = array_key_exists('title', $request->body)
            ? Validator::cleanString($request->input('title'), 140)
            : (string) ($existing['title'] ?? '');

        $description = array_key_exists('description', $request->body)
            ? ($request->input('description') !== null ? Validator::cleanString($request->input('description'), 1000) : null)
            : ($existing['description'] ?? null);
        if ($description === '') {
            $description = null;
        }

        $categoryIcon = array_key_exists('category_icon', $request->body)
            ? Validator::cleanString($request->input('category_icon'), 40)
            : (string) ($existing['category_icon'] ?? 'task_star');
        if ($categoryIcon === '') {
            $categoryIcon = 'task_star';
        }

        $coinsReward = array_key_exists('coins_reward', $request->body)
            ? (int) $request->input('coins_reward')
            : (int) ($existing['coins_reward'] ?? 10);

        $xpReward = array_key_exists('xp_reward', $request->body)
            ? (int) $request->input('xp_reward')
            : (int) ($existing['xp_reward'] ?? 20);

        $requiresPhoto = array_key_exists('requires_photo', $request->body)
            ? (bool) $request->input('requires_photo')
            : (bool) ($existing['requires_photo'] ?? true);

        $recurrenceType = array_key_exists('recurrence_type', $request->body)
            ? trim((string) $request->input('recurrence_type'))
            : (string) ($existing['recurrence_type'] ?? 'daily');

        $startDate = array_key_exists('start_date', $request->body)
            ? trim((string) $request->input('start_date'))
            : (string) ($existing['start_date'] ?? DateHelper::todayInTimezone($timezone));

        $endDateRaw = array_key_exists('end_date', $request->body)
            ? $request->input('end_date')
            : ($existing['end_date'] ?? null);
        $endDate = ($endDateRaw !== null && trim((string) $endDateRaw) !== '') ? trim((string) $endDateRaw) : null;

        $isActive = array_key_exists('is_active', $request->body)
            ? (bool) $request->input('is_active')
            : (bool) ($existing['is_active'] ?? true);

        $recurrenceDays = $existing['recurrence_days'] ?? null;
        if (array_key_exists('recurrence_days', $request->body)) {
            $rawDays = $request->input('recurrence_days');
            if (is_array($rawDays)) {
                $cleanDays = [];
                foreach ($rawDays as $d) {
                    $intD = (int) $d;
                    if ($intD >= 1 && $intD <= 7) {
                        $cleanDays[$intD] = (string) $intD;
                    }
                }
                ksort($cleanDays);
                $recurrenceDays = $cleanDays !== [] ? implode(',', $cleanDays) : null;
            } elseif (is_string($rawDays) && trim($rawDays) !== '') {
                $cleanDays = [];
                foreach (explode(',', $rawDays) as $d) {
                    $intD = (int) trim($d);
                    if ($intD >= 1 && $intD <= 7) {
                        $cleanDays[$intD] = (string) $intD;
                    }
                }
                ksort($cleanDays);
                $recurrenceDays = $cleanDays !== [] ? implode(',', $cleanDays) : null;
            } else {
                $recurrenceDays = null;
            }
        }

        if ($recurrenceType !== 'weekly_days') {
            $recurrenceDays = null;
        }

        $errors = [];
        if (mb_strlen($title, 'UTF-8') < 2) {
            $errors['title'] = 'Informe o titulo da tarefa (minimo 2 caracteres).';
        }
        if ($coinsReward < 0 || $coinsReward > 10000) {
            $errors['coins_reward'] = 'Recompensa em coins deve estar entre 0 e 10000.';
        }
        if ($xpReward < 0 || $xpReward > 10000) {
            $errors['xp_reward'] = 'Recompensa em XP deve estar entre 0 e 10000.';
        }
        if (!in_array($recurrenceType, ['once', 'daily', 'weekly_days'], true)) {
            $errors['recurrence_type'] = 'Recorrencia invalida. Use once, daily ou weekly_days.';
        }
        if ($recurrenceType === 'weekly_days' && ($recurrenceDays === null || $recurrenceDays === '')) {
            $errors['recurrence_days'] = 'Informe os dias da semana (1=Seg a 7=Dom) para tarefas semanais.';
        }
        if (!Validator::isValidDate($startDate)) {
            $errors['start_date'] = 'Data inicial invalida (use YYYY-MM-DD).';
        }
        if ($endDate !== null && (!Validator::isValidDate($endDate) || $endDate < $startDate)) {
            $errors['end_date'] = 'Data final invalida ou anterior a data inicial.';
        }

        $childIdsInput = $request->input('child_ids', []);
        if ($isCreate && (!is_array($childIdsInput) || $childIdsInput === [])) {
            $errors['child_ids'] = 'Informe pelo menos um filho para atribuir esta tarefa.';
        }

        if ($errors !== []) {
            Response::error('VALIDATION_ERROR', 'Dados invalidos na tarefa.', 422, $errors);
        }

        return [
            'title' => $title,
            'description' => $description,
            'category_icon' => $categoryIcon,
            'coins_reward' => $coinsReward,
            'xp_reward' => $xpReward,
            'requires_photo' => $requiresPhoto,
            'recurrence_type' => $recurrenceType,
            'recurrence_days' => $recurrenceDays,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'is_active' => $isActive,
            'child_ids' => is_array($childIdsInput) ? $childIdsInput : [],
        ];
    }

    /**
     * @param array<int, mixed> $rawChildIds
     * @return array<int, int>
     */
    private static function validateFamilyChildIds(PDO $pdo, int $familyId, array $rawChildIds): array
    {
        $ids = array_values(array_unique(array_filter(array_map('intval', $rawChildIds), static fn(int $id): bool => $id > 0)));
        if ($ids === []) {
            return [];
        }

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $stmt = $pdo->prepare(
            "SELECT id FROM children WHERE family_id = ? AND is_active = 1 AND id IN ({$placeholders})"
        );
        $stmt->execute(array_merge([$familyId], $ids));
        return array_map('intval', array_column($stmt->fetchAll(), 'id'));
    }

    /**
     * @param array<int, int> $templateIds
     * @return array<int, array<int, int>>
     */
    private static function fetchAssignmentsMap(PDO $pdo, array $templateIds): array
    {
        if ($templateIds === []) {
            return [];
        }

        $placeholders = implode(',', array_fill(0, count($templateIds), '?'));
        $stmt = $pdo->prepare(
            "SELECT task_template_id, child_id
             FROM task_assignments
             WHERE is_active = 1 AND task_template_id IN ({$placeholders})
             ORDER BY child_id ASC"
        );
        $stmt->execute($templateIds);

        $map = [];
        foreach ($stmt->fetchAll() as $row) {
            $tid = (int) $row['task_template_id'];
            $map[$tid][] = (int) $row['child_id'];
        }
        return $map;
    }

    /**
     * @param array<string, mixed> $tpl
     * @param array<int, int> $childIds
     * @return array<string, mixed>
     */
    private static function formatTemplate(array $tpl, array $childIds): array
    {
        $days = [];
        if ($tpl['recurrence_days'] !== null && trim((string) $tpl['recurrence_days']) !== '') {
            $days = array_map('intval', explode(',', (string) $tpl['recurrence_days']));
        }

        return [
            'id' => (int) $tpl['id'],
            'title' => (string) $tpl['title'],
            'description' => $tpl['description'] !== null ? (string) $tpl['description'] : null,
            'category_icon' => (string) $tpl['category_icon'],
            'coins_reward' => (int) $tpl['coins_reward'],
            'xp_reward' => (int) $tpl['xp_reward'],
            'requires_photo' => (bool) $tpl['requires_photo'],
            'recurrence_type' => (string) $tpl['recurrence_type'],
            'recurrence_days' => $days,
            'start_date' => (string) $tpl['start_date'],
            'end_date' => $tpl['end_date'] !== null ? (string) $tpl['end_date'] : null,
            'is_active' => (bool) $tpl['is_active'],
            'child_ids' => $childIds,
            'created_at' => (string) $tpl['created_at'],
        ];
    }
}
