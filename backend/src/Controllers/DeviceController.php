<?php

declare(strict_types=1);

namespace MyKids\Controllers;

use MyKids\Core\Database;
use MyKids\Core\Request;
use MyKids\Core\Response;
use MyKids\Core\Validator;

final class DeviceController
{
    public static function register(Request $request): void
    {
        $auth = $request->auth;
        $token = Validator::cleanString($request->input('expo_push_token', ''), 255);
        $platform = strtolower(trim((string) $request->input('platform', 'android')));

        if ($token === '') {
            Response::error('VALIDATION_ERROR', 'expo_push_token e obrigatorio.', 422);
        }
        if (!in_array($platform, ['android', 'ios', 'web'], true)) {
            $platform = 'android';
        }

        $ownerType = (string) $auth['actor_type'];
        $ownerId = $ownerType === 'guardian' ? (int) $auth['guardian_id'] : (int) $auth['child_id'];
        $familyId = (int) $auth['family_id'];

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'INSERT INTO device_tokens (family_id, owner_type, owner_id, expo_push_token, platform, is_active, last_seen_at)
             VALUES (:fid, :otype, :oid, :token, :platform, 1, UTC_TIMESTAMP())
             ON DUPLICATE KEY UPDATE
                 family_id = VALUES(family_id),
                 owner_type = VALUES(owner_type),
                 owner_id = VALUES(owner_id),
                 platform = VALUES(platform),
                 is_active = 1,
                 last_seen_at = UTC_TIMESTAMP()'
        );
        $stmt->execute([
            ':fid' => $familyId,
            ':otype' => $ownerType,
            ':oid' => $ownerId,
            ':token' => $token,
            ':platform' => $platform,
        ]);

        Response::json(['registered' => true], 200, 'Dispositivo registrado para notificacoes.');
    }

    public static function unregister(Request $request): void
    {
        $token = Validator::cleanString($request->input('expo_push_token', ''), 255);
        if ($token === '') {
            Response::error('VALIDATION_ERROR', 'expo_push_token e obrigatorio.', 422);
        }

        $pdo = Database::connection();
        $pdo->prepare('UPDATE device_tokens SET is_active = 0 WHERE expo_push_token = :token')
            ->execute([':token' => $token]);

        Response::json(['unregistered' => true], 200, 'Notificacoes desativadas para este dispositivo.');
    }
}
