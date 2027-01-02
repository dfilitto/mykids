<?php

declare(strict_types=1);

use MyKids\Controllers\AuthController;
use MyKids\Controllers\ChildController;
use MyKids\Controllers\DeviceController;
use MyKids\Controllers\ExecutionController;
use MyKids\Controllers\FamilyController;
use MyKids\Controllers\FinanceController;
use MyKids\Controllers\HealthController;
use MyKids\Controllers\ProfileAvatarController;
use MyKids\Controllers\RewardController;
use MyKids\Controllers\TaskController;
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
$requireChild = [AuthMiddleware::require(['child'])];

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
$router->patch('/api/v1/auth/profile', [ProfileAvatarController::class, 'updateGuardianProfile'], $requireGuardian);
$router->post('/api/v1/auth/avatar-photo', [ProfileAvatarController::class, 'uploadGuardianPhoto'], $requireGuardian);
$router->get('/api/v1/guardians/{guardianId}/avatar', [ProfileAvatarController::class, 'showGuardianPhoto'], $requireAny);

// Familia
$router->get('/api/v1/family', [FamilyController::class, 'show'], $requireGuardian);
$router->patch('/api/v1/family', [FamilyController::class, 'update'], $requireGuardian);

// Criancas
$router->get('/api/v1/children', [ChildController::class, 'index'], $requireGuardian);
$router->post('/api/v1/children', [ChildController::class, 'store'], $requireGuardian);
$router->patch('/api/v1/children/{childId}', [ChildController::class, 'update'], $requireGuardian);
$router->post('/api/v1/children/{childId}/regenerate-code', [ChildController::class, 'regenerateCode'], $requireGuardian);
$router->patch('/api/v1/children/{childId}/profile', [ProfileAvatarController::class, 'updateChildProfile'], $requireAny);
$router->post('/api/v1/children/{childId}/avatar-photo', [ProfileAvatarController::class, 'uploadChildPhoto'], $requireAny);
$router->get('/api/v1/children/{childId}/avatar', [ProfileAvatarController::class, 'showChildPhoto'], $requireAny);
$router->get('/api/v1/children/{childId}/dashboard', [ChildController::class, 'dashboard'], $requireAny);

// Tarefas & Agenda
$router->get('/api/v1/task-presets', [TaskController::class, 'listPresets'], $requireGuardian);
$router->post('/api/v1/tasks/from-presets', [TaskController::class, 'createFromPresets'], $requireGuardian);
$router->get('/api/v1/tasks', [TaskController::class, 'index'], $requireGuardian);
$router->post('/api/v1/tasks', [TaskController::class, 'store'], $requireGuardian);
$router->patch('/api/v1/tasks/{taskId}', [TaskController::class, 'update'], $requireGuardian);
$router->delete('/api/v1/tasks/{taskId}', [TaskController::class, 'destroy'], $requireGuardian);
$router->get('/api/v1/children/{childId}/schedule', [TaskController::class, 'childSchedule'], $requireAny);
$router->post('/api/v1/tasks/{taskId}/submit', [TaskController::class, 'submit'], $requireChild);

// Execucoes, Fotos & Validacao
$router->get('/api/v1/executions/pending-review', [ExecutionController::class, 'pendingReview'], $requireGuardian);
$router->get('/api/v1/executions/{executionId}/photo', [ExecutionController::class, 'photo'], $requireAny);
$router->post('/api/v1/executions/{executionId}/review', [ExecutionController::class, 'review'], $requireGuardian);

// Niveis & Premios
$router->get('/api/v1/reward-presets', [RewardController::class, 'listPresets'], $requireGuardian);
$router->post('/api/v1/rewards/from-presets', [RewardController::class, 'createFromPresets'], $requireGuardian);
$router->get('/api/v1/rewards', [RewardController::class, 'index'], $requireAny);
$router->post('/api/v1/rewards', [RewardController::class, 'store'], $requireGuardian);
$router->patch('/api/v1/rewards/{rewardId}', [RewardController::class, 'update'], $requireGuardian);
$router->post('/api/v1/unlocked-rewards/{unlockedId}/deliver', [RewardController::class, 'deliver'], $requireGuardian);

// Educacao Financeira (Extrato, Bonus, Mesada & Cofrinho)
$router->get('/api/v1/children/{childId}/transactions', [FinanceController::class, 'transactions'], $requireAny);
$router->post('/api/v1/children/{childId}/bonus', [FinanceController::class, 'grantBonus'], $requireGuardian);
$router->get('/api/v1/redemptions', [FinanceController::class, 'listRedemptions'], $requireAny);
$router->post('/api/v1/redemptions', [FinanceController::class, 'requestRedemption'], $requireChild);
$router->post('/api/v1/redemptions/{redemptionId}/review', [FinanceController::class, 'reviewRedemption'], $requireGuardian);
$router->get('/api/v1/children/{childId}/goals', [FinanceController::class, 'listGoals'], $requireAny);
$router->post('/api/v1/children/{childId}/goals', [FinanceController::class, 'createGoal'], $requireAny);
$router->post('/api/v1/goals/{goalId}/deposit', [FinanceController::class, 'depositGoal'], $requireChild);
$router->post('/api/v1/goals/{goalId}/withdraw', [FinanceController::class, 'withdrawGoal'], $requireChild);
$router->post('/api/v1/goals/{goalId}/complete', [FinanceController::class, 'completeGoal'], $requireChild);

// Notificacoes Push (Expo)
$router->post('/api/v1/devices/register', [DeviceController::class, 'register'], $requireAny);
$router->delete('/api/v1/devices/unregister', [DeviceController::class, 'unregister'], $requireAny);

$request = Request::capture();
$router->dispatch($request);
