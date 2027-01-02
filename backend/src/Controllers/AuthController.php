<?php

declare(strict_types=1);

namespace MyKids\Controllers;

use MyKids\Core\AuditLogger;
use MyKids\Core\Database;
use MyKids\Core\DateHelper;
use MyKids\Core\Env;
use MyKids\Core\Jwt;
use MyKids\Core\Request;
use MyKids\Core\Response;
use MyKids\Core\Validator;
use MyKids\Services\LevelService;
use Throwable;

final class AuthController
{
    public static function register(Request $request): void
    {
        $name = Validator::cleanString($request->input('name', ''), 120);
        $email = strtolower(Validator::cleanString($request->input('email', ''), 190));
        $password = (string) $request->input('password', '');
        $familyName = Validator::cleanString($request->input('family_name', ''), 120);
        $timezone = Validator::cleanString($request->input('timezone', 'America/Sao_Paulo'), 64);
        $avatarKey = Validator::cleanString($request->input('avatar_key', 'person_mom'), 40) ?: 'person_mom';

        $errors = [];
        if (mb_strlen($name, 'UTF-8') < 2) {
            $errors['name'] = 'Informe seu nome completo (minimo 2 caracteres).';
        }
        if (!Validator::isValidEmail($email)) {
            $errors['email'] = 'Informe um e-mail valido.';
        }
        if (strlen($password) < 6) {
            $errors['password'] = 'A senha deve ter no minimo 6 caracteres.';
        }
        if (!Validator::isValidTimezone($timezone)) {
            $errors['timezone'] = 'Fuso horario invalido.';
        }

        if ($errors !== []) {
            Response::error('VALIDATION_ERROR', 'Dados invalidos no cadastro.', 422, $errors);
        }

        if ($familyName === '') {
            $firstName = explode(' ', $name)[0];
            $familyName = 'Familia de ' . $firstName;
        }

        $pdo = Database::connection();

        $check = $pdo->prepare('SELECT id FROM guardians WHERE email = :email LIMIT 1');
        $check->execute([':email' => $email]);
        if ($check->fetch()) {
            Response::error('EMAIL_ALREADY_EXISTS', 'Ja existe uma conta cadastrada com este e-mail.', 409);
        }

        $pdo->beginTransaction();
        try {
            $stmtFam = $pdo->prepare(
                'INSERT INTO families (name, timezone, currency_code, coins_per_brl, min_redemption_coins)
                 VALUES (:name, :timezone, :currency, 10, 50)'
            );
            $stmtFam->execute([
                ':name' => $familyName,
                ':timezone' => $timezone,
                ':currency' => 'BRL',
            ]);
            $familyId = (int) $pdo->lastInsertId();

            $passwordHash = password_hash($password, PASSWORD_BCRYPT);
            $stmtGuard = $pdo->prepare(
                'INSERT INTO guardians (family_id, name, email, password_hash, avatar_key, role, last_login_at)
                 VALUES (:family_id, :name, :email, :password_hash, :avatar_key, :role, UTC_TIMESTAMP())'
            );
            $stmtGuard->execute([
                ':family_id' => $familyId,
                ':name' => $name,
                ':email' => $email,
                ':password_hash' => $passwordHash,
                ':avatar_key' => $avatarKey,
                ':role' => 'parent',
            ]);
            $guardianId = (int) $pdo->lastInsertId();

            AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'guardian_registered', 'guardian', $guardianId);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        $ttl = Env::int('JWT_TTL_SECONDS', 2592000);
        $token = Jwt::encode([
            'actor_type' => 'guardian',
            'guardian_id' => $guardianId,
            'family_id' => $familyId,
            'role' => 'parent',
        ], $ttl);

        Response::json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'expires_in' => $ttl,
            'guardian' => [
                'id' => $guardianId,
                'name' => $name,
                'email' => $email,
                'role' => 'parent',
                'has_pin' => false,
                'avatar_key' => $avatarKey,
                'avatar_photo_url' => null,
                'wallpaper_key' => 'wall_none',
            ],
            'family' => [
                'id' => $familyId,
                'name' => $familyName,
                'timezone' => $timezone,
                'currency_code' => 'BRL',
                'coins_per_brl' => 10,
                'min_redemption_coins' => 50,
            ],
        ], 201, 'Conta criada com sucesso.');
    }

    public static function login(Request $request): void
    {
        $email = strtolower(Validator::cleanString($request->input('email', ''), 190));
        $password = (string) $request->input('password', '');

        if (!Validator::isValidEmail($email) || $password === '') {
            Response::error('VALIDATION_ERROR', 'Informe e-mail e senha.', 422);
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT g.id, g.family_id, g.name, g.email, g.password_hash, g.role, g.is_active,
                    g.avatar_key, g.avatar_photo_path, g.wallpaper_key,
                    (g.pin_hash IS NOT NULL) AS has_pin,
                    f.name AS family_name, f.timezone, f.currency_code, f.coins_per_brl, f.min_redemption_coins, f.is_active AS family_active
             FROM guardians g
             INNER JOIN families f ON f.id = g.family_id
             WHERE g.email = :email
             LIMIT 1'
        );
        $stmt->execute([':email' => $email]);
        $row = $stmt->fetch();

        if (!$row || !password_verify($password, (string) $row['password_hash'])) {
            Response::error('INVALID_CREDENTIALS', 'E-mail ou senha incorretos.', 401);
        }

        if (!(bool) $row['is_active'] || !(bool) $row['family_active']) {
            Response::error('ACCOUNT_INACTIVE', 'Esta conta esta desativada.', 403);
        }

        $pdo->prepare('UPDATE guardians SET last_login_at = UTC_TIMESTAMP() WHERE id = :id')
            ->execute([':id' => (int) $row['id']]);

        $ttl = Env::int('JWT_TTL_SECONDS', 2592000);
        $token = Jwt::encode([
            'actor_type' => 'guardian',
            'guardian_id' => (int) $row['id'],
            'family_id' => (int) $row['family_id'],
            'role' => (string) $row['role'],
        ], $ttl);

        Response::json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'expires_in' => $ttl,
            'guardian' => [
                'id' => (int) $row['id'],
                'name' => (string) $row['name'],
                'email' => (string) $row['email'],
                'role' => (string) $row['role'],
                'has_pin' => (bool) $row['has_pin'],
                'avatar_key' => (string) ($row['avatar_key'] ?? 'person_mom'),
                'avatar_photo_url' => !empty($row['avatar_photo_path'])
                    ? ('/api/v1/guardians/' . (int) $row['id'] . '/avatar?v=' . substr(md5((string) $row['avatar_photo_path']), 0, 8))
                    : null,
                'wallpaper_key' => (string) ($row['wallpaper_key'] ?? 'wall_none'),
            ],
            'family' => [
                'id' => (int) $row['family_id'],
                'name' => (string) $row['family_name'],
                'timezone' => (string) $row['timezone'],
                'currency_code' => (string) $row['currency_code'],
                'coins_per_brl' => (int) $row['coins_per_brl'],
                'min_redemption_coins' => (int) $row['min_redemption_coins'],
            ],
        ], 200, 'Login realizado com sucesso.');
    }

    public static function childLogin(Request $request): void
    {
        $rawCode = strtoupper(Validator::cleanString($request->input('access_code', ''), 20));
        $normalized = preg_replace('/[^A-Z0-9]/', '', $rawCode) ?? '';

        if ($normalized === '') {
            Response::error('VALIDATION_ERROR', 'Informe o codigo de acesso fornecido pelo responsavel.', 422);
        }

        // Aceita tanto "MK-123456" quanto "MK123456" ou apenas "123456"
        if (str_starts_with($normalized, 'MK') && strlen($normalized) > 2) {
            $formattedCode = 'MK-' . substr($normalized, 2);
        } else {
            $formattedCode = 'MK-' . $normalized;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT c.id, c.family_id, c.name, c.nickname, c.avatar_key, c.avatar_photo_path,
                    c.theme_key, c.piggy_key, c.wallpaper_key, c.access_code, c.code_version,
                    c.xp_total, c.current_level, c.coins_balance, c.coins_locked_goals,
                    c.current_streak, c.best_streak, c.is_active,
                    f.name AS family_name, f.timezone, f.currency_code, f.coins_per_brl, f.min_redemption_coins, f.is_active AS family_active
             FROM children c
             INNER JOIN families f ON f.id = c.family_id
             WHERE c.access_code IN (:formatted, :raw)
             LIMIT 1'
        );
        $stmt->execute([
            ':formatted' => $formattedCode,
            ':raw' => $rawCode,
        ]);
        $child = $stmt->fetch();

        if (!$child) {
            Response::error('INVALID_ACCESS_CODE', 'Codigo de acesso invalido. Confira com o seu responsavel.', 401);
        }

        if (!(bool) $child['is_active'] || !(bool) $child['family_active']) {
            Response::error('ACCOUNT_INACTIVE', 'Perfil desativado pelo responsavel.', 403);
        }

        $ttl = Env::int('JWT_CHILD_TTL_SECONDS', 2592000);
        $token = Jwt::encode([
            'actor_type' => 'child',
            'child_id' => (int) $child['id'],
            'family_id' => (int) $child['family_id'],
            'code_version' => (int) $child['code_version'],
            'shared_mode' => false,
        ], $ttl);

        AuditLogger::log($pdo, (int) $child['family_id'], 'child', (int) $child['id'], 'child_logged_in', 'child', (int) $child['id']);

        Response::json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'expires_in' => $ttl,
            'shared_mode' => false,
            'child' => self::formatChildProfile($child, (int) $child['coins_per_brl']),
            'family' => [
                'id' => (int) $child['family_id'],
                'name' => (string) $child['family_name'],
                'timezone' => (string) $child['timezone'],
                'currency_code' => (string) $child['currency_code'],
                'coins_per_brl' => (int) $child['coins_per_brl'],
                'min_redemption_coins' => (int) $child['min_redemption_coins'],
            ],
        ], 200, 'Bem-vindo ao MyKids!');
    }

    public static function setPin(Request $request): void
    {
        $pin = trim((string) $request->input('pin', ''));
        $currentPassword = (string) $request->input('password', '');

        if (!Validator::isValidPin($pin)) {
            Response::error('VALIDATION_ERROR', 'O PIN deve conter exatamente 4 digitos numericos.', 422);
        }

        $guardianId = (int) $request->auth['guardian_id'];
        $familyId = (int) $request->auth['family_id'];
        $pdo = Database::connection();

        $stmt = $pdo->prepare('SELECT password_hash, pin_hash FROM guardians WHERE id = :id AND family_id = :family_id LIMIT 1');
        $stmt->execute([':id' => $guardianId, ':family_id' => $familyId]);
        $guardian = $stmt->fetch();

        if (!$guardian) {
            Response::error('NOT_FOUND', 'Responsavel nao encontrado.', 404);
        }

        // Se ja existe PIN cadastrado, exige confirmacao da senha da conta para alterar
        if ($guardian['pin_hash'] !== null && ($currentPassword === '' || !password_verify($currentPassword, (string) $guardian['password_hash']))) {
            Response::error('PASSWORD_REQUIRED', 'Informe sua senha atual para alterar o PIN.', 403);
        }

        $pinHash = password_hash($pin, PASSWORD_BCRYPT);
        $pdo->prepare('UPDATE guardians SET pin_hash = :pin_hash WHERE id = :id')
            ->execute([':pin_hash' => $pinHash, ':id' => $guardianId]);

        AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'guardian_pin_updated', 'guardian', $guardianId);

        Response::json(['has_pin' => true], 200, 'PIN configurado com sucesso.');
    }

    public static function verifyPin(Request $request): void
    {
        $pin = trim((string) $request->input('pin', ''));
        if (!Validator::isValidPin($pin)) {
            Response::error('VALIDATION_ERROR', 'Informe um PIN de 4 digitos.', 422);
        }

        $auth = $request->auth;
        $guardianId = null;

        if (($auth['actor_type'] ?? '') === 'guardian') {
            $guardianId = (int) $auth['guardian_id'];
        } elseif (($auth['actor_type'] ?? '') === 'child' && (bool) ($auth['is_shared_mode'] ?? false) && !empty($auth['guardian_id'])) {
            $guardianId = (int) $auth['guardian_id'];
        } else {
            Response::error('FORBIDDEN', 'Verificacao de PIN disponivel apenas no modo responsavel ou compartilhado.', 403);
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT pin_hash FROM guardians WHERE id = :id AND family_id = :family_id LIMIT 1');
        $stmt->execute([
            ':id' => $guardianId,
            ':family_id' => (int) $auth['family_id'],
        ]);
        $guardian = $stmt->fetch();

        if (!$guardian || $guardian['pin_hash'] === null) {
            Response::error('PIN_NOT_SET', 'Nenhum PIN foi configurado para esta conta.', 400);
        }

        if (!password_verify($pin, (string) $guardian['pin_hash'])) {
            Response::error('INVALID_PIN', 'PIN incorreto.', 401);
        }

        Response::json(['verified' => true], 200, 'PIN validado com sucesso.');
    }

    public static function switchToChild(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $guardianId = (int) $request->auth['guardian_id'];
        $familyId = (int) $request->auth['family_id'];

        if ($childId <= 0) {
            Response::error('VALIDATION_ERROR', 'ID da crianca invalido.', 422);
        }

        $pdo = Database::connection();

        // Exige PIN configurado antes de ativar o modo compartilhado para garantir retorno seguro
        $stmtGuard = $pdo->prepare('SELECT pin_hash FROM guardians WHERE id = :id LIMIT 1');
        $stmtGuard->execute([':id' => $guardianId]);
        $guardian = $stmtGuard->fetch();
        if (!$guardian || $guardian['pin_hash'] === null) {
            Response::error('PIN_REQUIRED', 'Configure um PIN de 4 digitos antes de ativar o Modo Crianca neste aparelho.', 409);
        }

        $stmt = $pdo->prepare(
            'SELECT c.*, f.coins_per_brl
             FROM children c
             INNER JOIN families f ON f.id = c.family_id
             WHERE c.id = :id AND c.family_id = :family_id AND c.is_active = 1
             LIMIT 1'
        );
        $stmt->execute([':id' => $childId, ':family_id' => $familyId]);
        $child = $stmt->fetch();

        if (!$child) {
            Response::error('NOT_FOUND', 'Crianca nao encontrada nesta familia.', 404);
        }

        // Token de sessao compartilhada (12 horas)
        $ttl = 43200;
        $childToken = Jwt::encode([
            'actor_type' => 'child',
            'child_id' => (int) $child['id'],
            'family_id' => $familyId,
            'guardian_id' => $guardianId,
            'code_version' => (int) $child['code_version'],
            'shared_mode' => true,
        ], $ttl);

        AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'switched_to_child_mode', 'child', $childId);

        Response::json([
            'access_token' => $childToken,
            'token_type' => 'Bearer',
            'expires_in' => $ttl,
            'shared_mode' => true,
            'child' => self::formatChildProfile($child, (int) $child['coins_per_brl']),
        ], 200, 'Modo Crianca ativado neste dispositivo.');
    }

    public static function me(Request $request): void
    {
        $auth = $request->auth;
        $familyId = (int) $auth['family_id'];
        $pdo = Database::connection();

        $stmtFam = $pdo->prepare(
            'SELECT id, name, timezone, currency_code, coins_per_brl, min_redemption_coins, plan_code
             FROM families WHERE id = :id LIMIT 1'
        );
        $stmtFam->execute([':id' => $familyId]);
        $family = $stmtFam->fetch();

        if (!$family) {
            Response::error('NOT_FOUND', 'Familia nao encontrada.', 404);
        }

        $timezone = (string) $family['timezone'];
        $serverClock = [
            'today' => DateHelper::todayInTimezone($timezone),
            'now' => DateHelper::nowIsoInTimezone($timezone),
            'timezone' => $timezone,
        ];

        if ($auth['actor_type'] === 'guardian') {
            $stmtG = $pdo->prepare(
                'SELECT id, name, email, role, avatar_key, avatar_photo_path, wallpaper_key, (pin_hash IS NOT NULL) AS has_pin
                 FROM guardians WHERE id = :id LIMIT 1'
            );
            $stmtG->execute([':id' => (int) $auth['guardian_id']]);
            $guardian = $stmtG->fetch();

            Response::json([
                'actor_type' => 'guardian',
                'shared_mode' => false,
                'guardian' => [
                    'id' => (int) $guardian['id'],
                    'name' => (string) $guardian['name'],
                    'email' => (string) $guardian['email'],
                    'role' => (string) $guardian['role'],
                    'has_pin' => (bool) $guardian['has_pin'],
                    'avatar_key' => (string) ($guardian['avatar_key'] ?? 'person_mom'),
                    'avatar_photo_url' => !empty($guardian['avatar_photo_path'])
                        ? ('/api/v1/guardians/' . (int) $guardian['id'] . '/avatar?v=' . substr(md5((string) $guardian['avatar_photo_path']), 0, 8))
                        : null,
                    'wallpaper_key' => (string) ($guardian['wallpaper_key'] ?? 'wall_none'),
                ],
                'family' => [
                    'id' => (int) $family['id'],
                    'name' => (string) $family['name'],
                    'timezone' => $timezone,
                    'currency_code' => (string) $family['currency_code'],
                    'coins_per_brl' => (int) $family['coins_per_brl'],
                    'min_redemption_coins' => (int) $family['min_redemption_coins'],
                    'plan_code' => (string) $family['plan_code'],
                ],
                'server_clock' => $serverClock,
            ]);
        }

        $stmtC = $pdo->prepare('SELECT * FROM children WHERE id = :id LIMIT 1');
        $stmtC->execute([':id' => (int) $auth['child_id']]);
        $child = $stmtC->fetch();

        Response::json([
            'actor_type' => 'child',
            'shared_mode' => (bool) ($auth['is_shared_mode'] ?? false),
            'child' => self::formatChildProfile($child, (int) $family['coins_per_brl']),
            'family' => [
                'id' => (int) $family['id'],
                'name' => (string) $family['name'],
                'timezone' => $timezone,
                'currency_code' => (string) $family['currency_code'],
                'coins_per_brl' => (int) $family['coins_per_brl'],
                'min_redemption_coins' => (int) $family['min_redemption_coins'],
            ],
            'server_clock' => $serverClock,
        ]);
    }

    /**
     * @param array<string, mixed> $child
     * @return array<string, mixed>
     */
    public static function formatChildProfile(array $child, int $coinsPerBrl): array
    {
        $xpTotal = (int) $child['xp_total'];
        $coinsBalance = (int) $child['coins_balance'];
        $coinsLocked = (int) $child['coins_locked_goals'];
        $levelInfo = LevelService::progress($xpTotal);

        return [
            'id' => (int) $child['id'],
            'name' => (string) $child['name'],
            'nickname' => $child['nickname'] !== null ? (string) $child['nickname'] : null,
            'birth_date' => $child['birth_date'] ?? null,
            'avatar_key' => (string) $child['avatar_key'],
            'avatar_photo_url' => !empty($child['avatar_photo_path'])
                ? ('/api/v1/children/' . (int) $child['id'] . '/avatar?v=' . substr(md5((string) $child['avatar_photo_path']), 0, 8))
                : null,
            'theme_key' => (string) ($child['theme_key'] ?? 'purple'),
            'piggy_key' => (string) ($child['piggy_key'] ?? 'piggy_classic'),
            'wallpaper_key' => (string) ($child['wallpaper_key'] ?? 'wall_none'),
            'xp_total' => $xpTotal,
            'current_level' => $levelInfo['level'],
            'level_progress' => $levelInfo,
            'coins_balance' => $coinsBalance,
            'coins_locked_goals' => $coinsLocked,
            'coins_total' => $coinsBalance + $coinsLocked,
            'estimated_brl_cents' => LevelService::coinsToMoneyCents($coinsBalance, $coinsPerBrl),
            'current_streak' => (int) $child['current_streak'],
            'best_streak' => (int) $child['best_streak'],
            'is_active' => (bool) $child['is_active'],
        ];
    }
}
