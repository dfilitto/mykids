<?php

declare(strict_types=1);

/**
 * Script CLI para enviar a pasta backend/ para o servidor Hostinger via FTP.
 * Uso: php backend/scripts/deploy_ftp.php [--include-env]
 *
 * Le configuracoes de backend/.deploy.env (arquivo ignorado pelo Git).
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Acesso negado.\n");
}

$backendRoot = dirname(__DIR__);
require_once $backendRoot . '/src/Core/Env.php';

use MyKids\Core\Env;

$deployEnvPath = $backendRoot . '/.deploy.env';
if (!is_file($deployEnvPath)) {
    fwrite(STDERR, "Erro: arquivo backend/.deploy.env nao encontrado. Copie .deploy.env.example e preencha.\n");
    exit(1);
}

Env::load($deployEnvPath);

$host = Env::get('FTP_HOST', '');
$port = Env::int('FTP_PORT', 21);
$user = Env::get('FTP_USER', '');
$pass = Env::get('FTP_PASS', '');
$remoteBase = rtrim((string) Env::get('FTP_REMOTE_DIR', '/'), '/');
$passive = Env::bool('FTP_PASSIVE', true);
$includeEnv = in_array('--include-env', $argv, true);
$includeApk = in_array('--include-apk', $argv, true);

if ($host === '' || $user === '' || $pass === '') {
    fwrite(STDERR, "Erro: FTP_HOST, FTP_USER e FTP_PASS sao obrigatorios em backend/.deploy.env.\n");
    exit(1);
}

echo "Conectando ao FTP {$host}:{$port}...\n";
$conn = @ftp_connect($host, $port, 20);
if (!$conn) {
    fwrite(STDERR, "Erro: nao foi possivel conectar ao servidor FTP.\n");
    exit(1);
}

if (!@ftp_login($conn, $user, $pass)) {
    ftp_close($conn);
    fwrite(STDERR, "Erro: falha na autenticacao FTP.\n");
    exit(1);
}

ftp_pasv($conn, $passive);

$excludeTop = [
    '.deploy.env',
    '.deploy.env.example',
    '.env.example',
    'scripts',
    'tests',
];
if (!$includeEnv) {
    $excludeTop[] = '.env';
}

$uploaded = 0;
$failed = 0;
$createdDirs = [];

$ensureRemoteDir = static function ($conn, string $remoteDir) use (&$createdDirs): void {
    $remoteDir = '/' . trim($remoteDir, '/');
    if ($remoteDir === '/' || isset($createdDirs[$remoteDir])) {
        return;
    }

    $parts = explode('/', trim($remoteDir, '/'));
    $current = '';
    foreach ($parts as $part) {
        $current .= '/' . $part;
        if (!isset($createdDirs[$current])) {
            @ftp_mkdir($conn, $current);
            $createdDirs[$current] = true;
        }
    }
};

$iterator = new RecursiveIteratorIterator(
    new RecursiveDirectoryIterator($backendRoot, FilesystemIterator::SKIP_DOTS),
    RecursiveIteratorIterator::SELF_FIRST
);

foreach ($iterator as $item) {
    /** @var SplFileInfo $item */
    $fullPath = $item->getPathname();
    $relative = str_replace('\\', '/', substr($fullPath, strlen($backendRoot) + 1));

    $topSegment = explode('/', $relative)[0];
    if (in_array($topSegment, $excludeTop, true)) {
        continue;
    }

    // Pula binarios .apk pesados em deploys comuns (use --include-apk para envia-los)
    if (!$includeApk && str_ends_with(strtolower($relative), '.apk')) {
        continue;
    }

    // Nao envia arquivos locais temporarios de uploads/logs (exceto .gitkeep e .htaccess)
    if (
        (str_starts_with($relative, 'storage/uploads/') || str_starts_with($relative, 'storage/logs/'))
        && !str_ends_with($relative, '.gitkeep')
        && !str_ends_with($relative, '.htaccess')
    ) {
        continue;
    }

    $remotePath = ($remoteBase === '' ? '' : $remoteBase) . '/' . $relative;

    if ($item->isDir()) {
        $ensureRemoteDir($conn, $remotePath);
        continue;
    }

    $parentDir = dirname($remotePath);
    if ($parentDir !== '.' && $parentDir !== '/') {
        $ensureRemoteDir($conn, $parentDir);
    }

    $ok = @ftp_put($conn, $remotePath, $fullPath, FTP_BINARY);
    if ($ok) {
        $uploaded++;
        echo "  [OK] {$relative}\n";
    } else {
        $failed++;
        fwrite(STDERR, "  [ERRO] {$relative}\n");
    }
}

ftp_close($conn);

echo "\nDeploy concluido: {$uploaded} arquivo(s) enviado(s), {$failed} erro(s).\n";
exit($failed > 0 ? 1 : 0);
