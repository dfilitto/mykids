<?php

declare(strict_types=1);

/**
 * Script CLI para aplicar o schema SQL no banco configurado em backend/.env.
 * Uso: php backend/scripts/migrate.php
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Acesso negado.\n");
}

$backendRoot = dirname(__DIR__);
require_once $backendRoot . '/src/Core/Autoloader.php';

use MyKids\Core\Autoloader;
use MyKids\Core\Database;
use MyKids\Core\Env;

Autoloader::register($backendRoot . '/src');
Env::load($backendRoot . '/.env');

$schemaFile = $backendRoot . '/database/schema.sql';
if (!is_file($schemaFile)) {
    fwrite(STDERR, "Erro: schema.sql nao encontrado.\n");
    exit(1);
}

$sql = (string) file_get_contents($schemaFile);
$pdo = Database::connection();

// Executa statement por statement para compatibilidade com PDO MySQL sem multi-query emulado
$statements = preg_split('/;\s*[\r\n]+/', $sql) ?: [];
$executed = 0;

foreach ($statements as $statement) {
    $clean = trim((string) preg_replace('/^\s*--.*$/m', '', $statement));
    if ($clean === '') {
        continue;
    }
    $pdo->exec($clean);
    $executed++;
}

echo "Migration concluida com sucesso ({$executed} comandos SQL executados).\n";
