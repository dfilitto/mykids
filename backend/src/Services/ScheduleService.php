<?php

declare(strict_types=1);

namespace MyKids\Services;

use DateTimeImmutable;
use MyKids\Core\DateHelper;
use PDO;

final class ScheduleService
{
    /**
     * Verifica se um template de tarefa e valido para uma data especifica (YYYY-MM-DD).
     *
     * @param array<string, mixed> $template
     */
    public static function templateAppliesOnDate(array $template, string $date): bool
    {
        $startDate = (string) $template['start_date'];
        $endDate = $template['end_date'] !== null ? (string) $template['end_date'] : null;

        if ($date < $startDate) {
            return false;
        }
        if ($endDate !== null && $date > $endDate) {
            return false;
        }

        $type = (string) $template['recurrence_type'];
        if ($type === 'once') {
            return $date === $startDate;
        }

        if ($type === 'daily') {
            return true;
        }

        if ($type === 'weekly_days') {
            $daysRaw = (string) ($template['recurrence_days'] ?? '');
            if ($daysRaw === '') {
                return false;
            }
            $days = array_map('trim', explode(',', $daysRaw));
            $isoDow = (new DateTimeImmutable($date))->format('N'); // 1=Seg .. 7=Dom
            return in_array($isoDow, $days, true);
        }

        return false;
    }

    /**
     * Retorna a segunda-feira da semana contendo $date.
     */
    public static function weekStartMonday(string $date): string
    {
        $dt = new DateTimeImmutable($date);
        $dow = (int) $dt->format('N'); // 1=Seg .. 7=Dom
        if ($dow === 1) {
            return $dt->format('Y-m-d');
        }
        return $dt->modify('-' . ($dow - 1) . ' days')->format('Y-m-d');
    }

    /**
     * Monta a agenda de uma crianca para um intervalo de datas [startDate..endDate].
     * Aplica rigorosamente a regra de interacao somente no dia atual (fuso da familia).
     *
     * @return array{
     *   today: string,
     *   start_date: string,
     *   end_date: string,
     *   days: array<int, array<string, mixed>>
     * }
     */
    public static function buildRangeSchedule(
        PDO $pdo,
        int $familyId,
        int $childId,
        string $timezone,
        string $startDate,
        string $endDate
    ): array {
        $today = DateHelper::todayInTimezone($timezone);

        // Templates atribuidos ao filho que podem intersectar o periodo
        $stmtTemplates = $pdo->prepare(
            'SELECT tt.*
             FROM task_templates tt
             INNER JOIN task_assignments ta
                 ON ta.task_template_id = tt.id
                AND ta.child_id = :child_id
                AND ta.is_active = 1
             WHERE tt.family_id = :family_id
               AND tt.is_active = 1
               AND tt.start_date <= :end_date
               AND (tt.end_date IS NULL OR tt.end_date >= :start_date)
             ORDER BY tt.id ASC'
        );
        $stmtTemplates->execute([
            ':child_id' => $childId,
            ':family_id' => $familyId,
            ':start_date' => $startDate,
            ':end_date' => $endDate,
        ]);
        $templates = $stmtTemplates->fetchAll();

        // Execucoes ja registradas no periodo (mesmo que template tenha sido desativado depois)
        $stmtExec = $pdo->prepare(
            'SELECT te.*, tt.title AS tpl_title, tt.description AS tpl_description,
                    tt.category_icon AS tpl_icon, tt.coins_reward AS tpl_coins,
                    tt.xp_reward AS tpl_xp, tt.requires_photo AS tpl_requires_photo
             FROM task_executions te
             INNER JOIN task_templates tt ON tt.id = te.task_template_id
             WHERE te.family_id = :family_id
               AND te.child_id = :child_id
               AND te.scheduled_date BETWEEN :start_date AND :end_date'
        );
        $stmtExec->execute([
            ':family_id' => $familyId,
            ':child_id' => $childId,
            ':start_date' => $startDate,
            ':end_date' => $endDate,
        ]);

        /** @var array<string, array<int, array<string, mixed>>> $execMap */
        $execMap = [];
        foreach ($stmtExec->fetchAll() as $ex) {
            $d = (string) $ex['scheduled_date'];
            $tid = (int) $ex['task_template_id'];
            $execMap[$d][$tid] = $ex;
        }

        $days = [];
        $cursor = new DateTimeImmutable($startDate);
        $limit = new DateTimeImmutable($endDate);

        while ($cursor <= $limit) {
            $dateStr = $cursor->format('Y-m-d');
            $isToday = ($dateStr === $today);
            $isPast = ($dateStr < $today);
            $isFuture = ($dateStr > $today);

            $dayTasks = [];
            $seenTemplateIds = [];

            foreach ($templates as $tpl) {
                if (!self::templateAppliesOnDate($tpl, $dateStr)) {
                    continue;
                }

                $tid = (int) $tpl['id'];
                $seenTemplateIds[$tid] = true;
                $exec = $execMap[$dateStr][$tid] ?? null;

                $dayTasks[] = self::formatScheduledTask($tpl, $exec, $dateStr, $today);
            }

            // Inclui execucoes historicas de templates arquivados/desatribuidos posteriormente
            if (isset($execMap[$dateStr])) {
                foreach ($execMap[$dateStr] as $tid => $exec) {
                    if (isset($seenTemplateIds[$tid])) {
                        continue;
                    }
                    $fakeTpl = [
                        'id' => $tid,
                        'title' => $exec['tpl_title'],
                        'description' => $exec['tpl_description'],
                        'category_icon' => $exec['tpl_icon'],
                        'coins_reward' => $exec['tpl_coins'],
                        'xp_reward' => $exec['tpl_xp'],
                        'requires_photo' => $exec['tpl_requires_photo'],
                    ];
                    $dayTasks[] = self::formatScheduledTask($fakeTpl, $exec, $dateStr, $today);
                }
            }

            $days[] = [
                'date' => $dateStr,
                'weekday_iso' => (int) $cursor->format('N'),
                'is_today' => $isToday,
                'is_past' => $isPast,
                'is_future' => $isFuture,
                'tasks' => $dayTasks,
            ];

            $cursor = $cursor->modify('+1 day');
        }

        return [
            'today' => $today,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'days' => $days,
        ];
    }

    /**
     * @param array<string, mixed> $tpl
     * @param array<string, mixed>|null $exec
     * @return array<string, mixed>
     */
    private static function formatScheduledTask(array $tpl, ?array $exec, string $dateStr, string $today): array
    {
        $isToday = ($dateStr === $today);
        $isPast = ($dateStr < $today);

        if ($exec !== null) {
            $status = (string) $exec['status']; // in_review | approved | rejected
            $allowResubmit = (bool) $exec['allow_resubmit'];
            $canInteract = ($isToday && $status === 'rejected' && $allowResubmit);

            $executionData = [
                'id' => (int) $exec['id'],
                'status' => $status,
                'child_note' => $exec['child_note'],
                'photo_status' => (string) $exec['photo_status'],
                'has_active_photo' => ((string) $exec['photo_status'] === 'stored'),
                'photo_url' => ((string) $exec['photo_status'] === 'stored') ? ('/api/v1/executions/' . (int) $exec['id'] . '/photo') : null,
                'submitted_at' => $exec['submitted_at'],
                'reviewed_at' => $exec['reviewed_at'],
                'review_note' => $exec['review_note'],
                'allow_resubmit' => $allowResubmit,
                'resubmit_count' => (int) $exec['resubmit_count'],
                'coins_awarded' => (int) $exec['coins_awarded'],
                'xp_awarded' => (int) $exec['xp_awarded'],
            ];
        } else {
            if ($isPast) {
                $status = 'missed';
                $canInteract = false;
            } elseif ($isToday) {
                $status = 'today_pending';
                $canInteract = true;
            } else {
                $status = 'upcoming';
                $canInteract = false;
            }
            $executionData = null;
        }

        return [
            'task_template_id' => (int) $tpl['id'],
            'scheduled_date' => $dateStr,
            'title' => (string) $tpl['title'],
            'description' => $tpl['description'] !== null ? (string) $tpl['description'] : null,
            'category_icon' => (string) $tpl['category_icon'],
            'coins_reward' => (int) $tpl['coins_reward'],
            'xp_reward' => (int) $tpl['xp_reward'],
            'requires_photo' => (bool) $tpl['requires_photo'],
            'status' => $status,
            'can_interact' => $canInteract,
            'execution' => $executionData,
        ];
    }
}
