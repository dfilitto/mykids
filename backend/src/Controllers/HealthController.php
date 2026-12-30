<?php

declare(strict_types=1);

namespace MyKids\Controllers;

use MyKids\Core\Database;
use MyKids\Core\Env;
use MyKids\Core\Request;
use MyKids\Core\Response;
use Throwable;

final class HealthController
{
    public static function index(Request $request): void
    {
        Response::json([
            'app' => Env::get('APP_NAME', 'MyKids API'),
            'version' => '1.0.0-m1',
            'status' => 'online',
            'docs' => '/api/v1/health',
        ]);
    }

    public static function check(Request $request): void
    {
        $dbStatus = 'ok';
        $dbTables = 0;

        try {
            $pdo = Database::connection();
            $stmt = $pdo->query('SHOW TABLES');
            $tables = $stmt ? $stmt->fetchAll() : [];
            $dbTables = count($tables);
        } catch (Throwable $e) {
            $dbStatus = Env::bool('APP_DEBUG', false) ? 'error: ' . $e->getMessage() : 'error';
        }

        Response::json([
            'app' => Env::get('APP_NAME', 'MyKids API'),
            'version' => '1.0.0-m1',
            'php_version' => PHP_VERSION,
            'database' => $dbStatus,
            'tables_count' => $dbTables,
            'server_time_utc' => gmdate(DATE_ATOM),
        ], $dbStatus === 'ok' ? 200 : 503);
    }
}
