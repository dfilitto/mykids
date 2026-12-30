<?php

declare(strict_types=1);

/**
 * Rotina agendada (Cron Job Hostinger) para excluir fotos enviadas ha mais de 15 dias
 * que ainda nao foram validadas pelo responsavel.
 *
 * Configuracao recomendada no hPanel Hostinger (Cron Jobs):
 * 0 3 * * * /usr/bin/php /home/u898044484/domains/dfilitto.com.br/public_html/mykids/cron/cleanup_photos.php
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Acesso negado.\n");
}

$backendRoot = dirname(__DIR__);
require_once $backendRoot . '/src/Core/Autoloader.php';

use MyKids\Core\AuditLogger;
use MyKids\Core\Autoloader;
use MyKids\Core\Database;
use MyKids\Core\Env;
use MyKids\Services\PhotoStorageService;

Autoloader::register($backendRoot . '/src');
Env::load($backendRoot . '/.env');

date_default_timezone_set('UTC');

$days = max(1, Env::int('PHOTO_EXPIRATION_DAYS', 15));
$pdo = Database::connection();

$stmt = $pdo->prepare(
    'SELECT id, family_id, photo_path
     FROM task_executions
     WHERE photo_status = "stored"
       AND photo_uploaded_at IS NOT NULL
       AND photo_uploaded_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL :days DAY)
     LIMIT 500'
);
$stmt->bindValue(':days', $days, PDO::PARAM_INT);
$stmt->execute();
$rows = $stmt->fetchAll();

$deletedFiles = 0;
$updatedRows = 0;

$stmtUpdate = $pdo->prepare(
    'UPDATE task_executions
     SET photo_path = NULL,
         photo_status = "deleted_expired"
     WHERE id = :id'
);

foreach ($rows as $row) {
    $path = $row['photo_path'] !== null ? (string) $row['photo_path'] : null;
    if (PhotoStorageService::deletePhoto($path)) {
        $deletedFiles++;
    }
    $stmtUpdate->execute([':id' => (int) $row['id']]);
    $updatedRows++;
}

if ($updatedRows > 0) {
    AuditLogger::log($pdo, null, 'system', null, 'cron_cleanup_expired_photos', 'task_execution', null, [
        'expiration_days' => $days,
        'updated_rows' => $updatedRows,
        'deleted_files' => $deletedFiles,
    ]);
}

echo sprintf(
    "[%s] Cleanup concluido: %d registro(s) expirado(s) (> %d dias), %d arquivo(s) removido(s) do disco.\n",
    gmdate(DATE_ATOM),
    $updatedRows,
    $days,
    $deletedFiles
);
