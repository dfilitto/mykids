<?php

declare(strict_types=1);

namespace MyKids\Controllers;

use MyKids\Core\AuditLogger;
use MyKids\Core\Database;
use MyKids\Core\Request;
use MyKids\Core\Response;
use MyKids\Core\Validator;
use MyKids\Services\PhotoStorageService;
use RuntimeException;

final class ProfileAvatarController
{
    public static function updateGuardianProfile(Request $request): void
    {
        $guardianId = (int) $request->auth['guardian_id'];
        $familyId = (int) $request->auth['family_id'];
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            'SELECT id, name, email, role, avatar_key, avatar_photo_path, wallpaper_key, (pin_hash IS NOT NULL) AS has_pin
             FROM guardians WHERE id = :id AND family_id = :fid LIMIT 1'
        );
        $stmt->execute([':id' => $guardianId, ':fid' => $familyId]);
        $existing = $stmt->fetch();

        if (!$existing) {
            Response::error('NOT_FOUND', 'Responsavel nao encontrado.', 404);
        }

        $fields = [];
        $params = [':id' => $guardianId];
        $oldPhotoToDelete = null;

        if (array_key_exists('name', $request->body)) {
            $name = Validator::cleanString($request->input('name'), 120);
            if (mb_strlen($name, 'UTF-8') < 2) {
                Response::error('VALIDATION_ERROR', 'Informe um nome com ao menos 2 caracteres.', 422);
            }
            $fields[] = 'name = :name';
            $params[':name'] = $name;
        }

        if (array_key_exists('avatar_key', $request->body)) {
            $avatarKey = Validator::cleanString($request->input('avatar_key'), 40);
            if ($avatarKey !== '') {
                $fields[] = 'avatar_key = :avatar_key';
                $params[':avatar_key'] = $avatarKey;
            }
        }

        if (array_key_exists('wallpaper_key', $request->body)) {
            $wallKey = Validator::cleanString($request->input('wallpaper_key'), 40);
            if ($wallKey !== '') {
                $fields[] = 'wallpaper_key = :wallpaper_key';
                $params[':wallpaper_key'] = $wallKey;
            }
        }

        if (!empty($request->body['clear_photo'])) {
            $fields[] = 'avatar_photo_path = NULL';
            if (!empty($existing['avatar_photo_path'])) {
                $oldPhotoToDelete = (string) $existing['avatar_photo_path'];
            }
        }

        if ($fields !== []) {
            $pdo->prepare('UPDATE guardians SET ' . implode(', ', $fields) . ' WHERE id = :id')->execute($params);
            AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'guardian_profile_updated', 'guardian', $guardianId);
        }

        if ($oldPhotoToDelete !== null) {
            PhotoStorageService::deletePhoto($oldPhotoToDelete);
        }

        $stmt->execute([':id' => $guardianId, ':fid' => $familyId]);
        $updated = $stmt->fetch();

        Response::json([
            'id' => (int) $updated['id'],
            'name' => (string) $updated['name'],
            'email' => (string) $updated['email'],
            'role' => (string) $updated['role'],
            'has_pin' => (bool) $updated['has_pin'],
            'avatar_key' => (string) $updated['avatar_key'],
            'avatar_photo_url' => !empty($updated['avatar_photo_path'])
                ? ('/api/v1/guardians/' . (int) $updated['id'] . '/avatar?v=' . substr(md5((string) $updated['avatar_photo_path']), 0, 8))
                : null,
            'wallpaper_key' => (string) ($updated['wallpaper_key'] ?? 'wall_none'),
        ], 200, 'Perfil atualizado com sucesso.');
    }

    public static function uploadGuardianPhoto(Request $request): void
    {
        $guardianId = (int) $request->auth['guardian_id'];
        $familyId = (int) $request->auth['family_id'];

        $hasFile = isset($_FILES['photo']) && is_array($_FILES['photo']);
        $photoBase64 = is_string($request->input('photo_base64')) ? trim((string) $request->input('photo_base64')) : '';

        if (!$hasFile && $photoBase64 === '') {
            Response::error('PHOTO_REQUIRED', 'Envie uma foto valida no campo photo ou photo_base64.', 422);
        }

        try {
            $stored = $hasFile
                ? PhotoStorageService::storeAvatarPhoto($_FILES['photo'], $familyId)
                : PhotoStorageService::storeBase64AvatarPhoto($photoBase64, $familyId);
        } catch (RuntimeException $e) {
            Response::error('INVALID_PHOTO', $e->getMessage(), 422);
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT avatar_photo_path FROM guardians WHERE id = :id AND family_id = :fid LIMIT 1');
        $stmt->execute([':id' => $guardianId, ':fid' => $familyId]);
        $oldPath = $stmt->fetchColumn();

        $pdo->prepare('UPDATE guardians SET avatar_photo_path = :path WHERE id = :id')
            ->execute([':path' => $stored['relative_path'], ':id' => $guardianId]);

        if (is_string($oldPath) && $oldPath !== '') {
            PhotoStorageService::deletePhoto($oldPath);
        }

        AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'guardian_avatar_photo_updated', 'guardian', $guardianId);

        Response::json([
            'avatar_photo_url' => '/api/v1/guardians/' . $guardianId . '/avatar?v=' . substr(md5($stored['relative_path']), 0, 8),
        ], 200, 'Foto de perfil atualizada!');
    }

    public static function showGuardianPhoto(Request $request): void
    {
        $guardianId = (int) $request->param('guardianId', 0);
        $familyId = (int) $request->auth['family_id'];

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT avatar_photo_path FROM guardians WHERE id = :id AND family_id = :fid LIMIT 1');
        $stmt->execute([':id' => $guardianId, ':fid' => $familyId]);
        $path = $stmt->fetchColumn();

        self::streamAvatarOr404(is_string($path) ? $path : null);
    }

    public static function updateChildProfile(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $auth = $request->auth;
        $familyId = (int) $auth['family_id'];

        if ($auth['actor_type'] === 'child' && (int) $auth['child_id'] !== $childId) {
            Response::error('FORBIDDEN', 'Voce so pode alterar o seu proprio perfil.', 403);
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT * FROM children WHERE id = :id AND family_id = :fid LIMIT 1');
        $stmt->execute([':id' => $childId, ':fid' => $familyId]);
        $existing = $stmt->fetch();

        if (!$existing) {
            Response::error('NOT_FOUND', 'Crianca nao encontrada nesta familia.', 404);
        }

        $fields = [];
        $params = [':id' => $childId, ':fid' => $familyId];
        $oldPhotoToDelete = null;

        if (array_key_exists('nickname', $request->body)) {
            $nick = $request->input('nickname') !== null ? Validator::cleanString($request->input('nickname'), 60) : null;
            $fields[] = 'nickname = :nickname';
            $params[':nickname'] = ($nick !== null && $nick !== '') ? $nick : null;
        }

        if (array_key_exists('avatar_key', $request->body)) {
            $avatarKey = Validator::cleanString($request->input('avatar_key'), 40);
            if ($avatarKey !== '') {
                $fields[] = 'avatar_key = :avatar_key';
                $params[':avatar_key'] = $avatarKey;
            }
        }

        if (array_key_exists('theme_key', $request->body)) {
            $themeKey = Validator::cleanString($request->input('theme_key'), 30);
            if ($themeKey !== '') {
                $fields[] = 'theme_key = :theme_key';
                $params[':theme_key'] = $themeKey;
            }
        }

        if (array_key_exists('piggy_key', $request->body)) {
            $piggyKey = Validator::cleanString($request->input('piggy_key'), 40);
            if ($piggyKey !== '') {
                $fields[] = 'piggy_key = :piggy_key';
                $params[':piggy_key'] = $piggyKey;
            }
        }

        if (array_key_exists('wallpaper_key', $request->body)) {
            $wallKey = Validator::cleanString($request->input('wallpaper_key'), 40);
            if ($wallKey !== '') {
                $fields[] = 'wallpaper_key = :wallpaper_key';
                $params[':wallpaper_key'] = $wallKey;
            }
        }

        if (!empty($request->body['clear_photo'])) {
            $fields[] = 'avatar_photo_path = NULL';
            if (!empty($existing['avatar_photo_path'])) {
                $oldPhotoToDelete = (string) $existing['avatar_photo_path'];
            }
        }

        if ($fields !== []) {
            $pdo->prepare('UPDATE children SET ' . implode(', ', $fields) . ' WHERE id = :id AND family_id = :fid')
                ->execute($params);
            $actorType = (string) $auth['actor_type'];
            $actorId = $actorType === 'guardian' ? (int) $auth['guardian_id'] : (int) $auth['child_id'];
            AuditLogger::log($pdo, $familyId, $actorType, $actorId, 'child_profile_updated', 'child', $childId);
        }

        if ($oldPhotoToDelete !== null) {
            PhotoStorageService::deletePhoto($oldPhotoToDelete);
        }

        $stmt->execute([':id' => $childId, ':fid' => $familyId]);
        $updated = $stmt->fetch();
        $stmtFam = $pdo->prepare('SELECT coins_per_brl FROM families WHERE id = :id LIMIT 1');
        $stmtFam->execute([':id' => $familyId]);
        $coinsPerBrl = (int) ($stmtFam->fetchColumn() ?: 10);

        Response::json(AuthController::formatChildProfile($updated, $coinsPerBrl), 200, 'Perfil atualizado!');
    }

    public static function uploadChildPhoto(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $auth = $request->auth;
        $familyId = (int) $auth['family_id'];

        if ($auth['actor_type'] === 'child' && (int) $auth['child_id'] !== $childId) {
            Response::error('FORBIDDEN', 'Voce so pode alterar a sua propria foto.', 403);
        }

        $actorType = (string) $auth['actor_type'];
        $actorId = $actorType === 'guardian' ? (int) $auth['guardian_id'] : (int) $auth['child_id'];

        $hasFile = isset($_FILES['photo']) && is_array($_FILES['photo']);
        $photoBase64 = is_string($request->input('photo_base64')) ? trim((string) $request->input('photo_base64')) : '';

        if (!$hasFile && $photoBase64 === '') {
            Response::error('PHOTO_REQUIRED', 'Envie uma foto valida no campo photo ou photo_base64.', 422);
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT id, avatar_photo_path FROM children WHERE id = :id AND family_id = :fid LIMIT 1');
        $stmt->execute([':id' => $childId, ':fid' => $familyId]);
        $child = $stmt->fetch();

        if (!$child) {
            Response::error('NOT_FOUND', 'Crianca nao encontrada nesta familia.', 404);
        }

        try {
            $stored = $hasFile
                ? PhotoStorageService::storeAvatarPhoto($_FILES['photo'], $familyId)
                : PhotoStorageService::storeBase64AvatarPhoto($photoBase64, $familyId);
        } catch (RuntimeException $e) {
            Response::error('INVALID_PHOTO', $e->getMessage(), 422);
        }

        $pdo->prepare('UPDATE children SET avatar_photo_path = :path WHERE id = :id')
            ->execute([':path' => $stored['relative_path'], ':id' => $childId]);

        if (!empty($child['avatar_photo_path'])) {
            PhotoStorageService::deletePhoto((string) $child['avatar_photo_path']);
        }

        AuditLogger::log($pdo, $familyId, $actorType, $actorId, 'child_avatar_photo_updated', 'child', $childId);

        Response::json([
            'child_id' => $childId,
            'avatar_photo_url' => '/api/v1/children/' . $childId . '/avatar?v=' . substr(md5($stored['relative_path']), 0, 8),
        ], 200, 'Foto da crianca atualizada!');
    }

    public static function showChildPhoto(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $familyId = (int) $request->auth['family_id'];

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT avatar_photo_path FROM children WHERE id = :id AND family_id = :fid LIMIT 1');
        $stmt->execute([':id' => $childId, ':fid' => $familyId]);
        $path = $stmt->fetchColumn();

        self::streamAvatarOr404(is_string($path) ? $path : null);
    }

    private static function streamAvatarOr404(?string $relativePath): void
    {
        $file = PhotoStorageService::locatePhoto($relativePath);
        if ($file === null) {
            Response::error('AVATAR_NOT_FOUND', 'Foto de perfil nao encontrada.', 404);
        }

        http_response_code(200);
        header('Content-Type: ' . $file['mime']);
        header('Content-Length: ' . (string) filesize($file['path']));
        header('Cache-Control: private, max-age=3600');
        readfile($file['path']);
        exit;
    }
}
