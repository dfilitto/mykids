<?php

declare(strict_types=1);

use MyKids\Controllers\AuthController;
use MyKids\Controllers\ChildController;
use MyKids\Controllers\FamilyController;
use MyKids\Controllers\HealthController;
use MyKids\Core\Autoloader;
use MyKids\Core\Env;
use MyKids\Core\Request;
use MyKids\Core\Response;
use MyKids\Core\Router;
use MyKids\Middleware\AuthMiddleware;

$backendRoot = dirname(__DIR__);

require_once $backendRoot . '/src/Core/Autoloader.php';
Autoloader::register($backendRoot . '/src');
Env::load($backendRoot . '/.env');

date_default_timezone_set('UTC');

// CORS para App Mobile (Expo) e futuro CMS Web
$allowedOrigin = Env::get('CORS_ALLOWED_ORIGIN', '*');
header('Access-Control-Allow-Origin: ' . $allowedOrigin);
header('Access-Control-Allow-Methods: GET, POST, PATCH, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Authorization, Content-Type, Accept, X-Requested-With');
header('Access-Control-Max-Age: 86400');

if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

set_exception_handler(static function (Throwable $e): void {
    $debug = Env::bool('APP_DEBUG', false);
    $details = $debug ? [
        'exception' => get_class($e),
        'message' => $e->getMessage(),
        'file' => $e->getFile(),
        'line' => $e->getLine(),
    ] : [];

    Response::error(
        'INTERNAL_SERVER_ERROR',
        $debug ? $e->getMessage() : 'Ocorreu um erro interno no servidor.',
        500,
        $details
    );
});

$router = new Router();

$requireAny = [AuthMiddleware::require(['guardian', 'child'])];
$requireGuardian = [AuthMiddleware::require(['guardian'])];

// Health & Root
$router->get('/', [HealthController::class, 'index']);
$router->get('/api/v1/health', [HealthController::class, 'check']);

// Autenticacao & Sessao
$router->post('/api/v1/auth/register', [AuthController::class, 'register']);
$router->post('/api/v1/auth/login', [AuthController::class, 'login']);
$router->post('/api/v1/auth/child-login', [AuthController::class, 'childLogin']);
$router->post('/api/v1/auth/pin', [AuthController::class, 'setPin'], $requireGuardian);
$router->post('/api/v1/auth/verify-pin', [AuthController::class, 'verifyPin'], $requireAny);
$router->post('/api/v1/auth/switch-to-child/{childId}', [AuthController::class, 'switchToChild'], $requireGuardian);
$router->get('/api/v1/auth/me', [AuthController::class, 'me'], $requireAny);

// Familia
$router->get('/api/v1/family', [FamilyController::class, 'show'], $requireGuardian);
$router->patch('/api/v1/family', [FamilyController::class, 'update'], $requireGuardian);

// Criancas
$router->get('/api/v1/children', [ChildController::class, 'index'], $requireGuardian);
$router->post('/api/v1/children', [ChildController::class, 'store'], $requireGuardian);
$router->patch('/api/v1/children/{childId}', [ChildController::class, 'update'], $requireGuardian);
$router->post('/api/v1/children/{childId}/regenerate-code', [ChildController::class, 'regenerateCode'], $requireGuardian);
$router->get('/api/v1/children/{childId}/dashboard', [ChildController::class, 'dashboard'], $requireAny);

$request = Request::capture();
$router->dispatch($request);
