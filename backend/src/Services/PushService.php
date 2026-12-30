<?php

declare(strict_types=1);

namespace MyKids\Services;

use PDO;

final class PushService
{
    private const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

    /**
     * @param array<string, mixed> $data
     */
    public static function notifyFamilyGuardians(PDO $pdo, int $familyId, string $title, string $body, array $data = []): void
    {
        $stmt = $pdo->prepare(
            'SELECT dt.expo_push_token
             FROM device_tokens dt
             WHERE dt.family_id = :family_id
               AND dt.owner_type = "guardian"
               AND dt.is_active = 1'
        );
        $stmt->execute([':family_id' => $familyId]);
        $tokens = array_column($stmt->fetchAll(), 'expo_push_token');

        self::sendBatch($tokens, $title, $body, $data);
    }

    /**
     * @param array<string, mixed> $data
     */
    public static function notifyChild(PDO $pdo, int $childId, string $title, string $body, array $data = []): void
    {
        $stmt = $pdo->prepare(
            'SELECT dt.expo_push_token
             FROM device_tokens dt
             WHERE dt.owner_type = "child"
               AND dt.owner_id = :child_id
               AND dt.is_active = 1'
        );
        $stmt->execute([':child_id' => $childId]);
        $tokens = array_column($stmt->fetchAll(), 'expo_push_token');

        self::sendBatch($tokens, $title, $body, $data);
    }

    /**
     * @param array<int, string> $tokens
     * @param array<string, mixed> $data
     */
    private static function sendBatch(array $tokens, string $title, string $body, array $data): void
    {
        if ($tokens === [] || !function_exists('curl_init')) {
            return;
        }

        $messages = [];
        foreach ($tokens as $token) {
            if (!str_starts_with($token, 'ExponentPushToken[') && !str_starts_with($token, 'ExpoPushToken[')) {
                continue;
            }
            $messages[] = [
                'to' => $token,
                'sound' => 'default',
                'title' => $title,
                'body' => $body,
                'data' => $data,
            ];
        }

        if ($messages === []) {
            return;
        }

        try {
            $ch = curl_init(self::EXPO_PUSH_URL);
            if ($ch === false) {
                return;
            }
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_HTTPHEADER => [
                    'Accept: application/json',
                    'Accept-encoding: gzip, deflate',
                    'Content-Type: application/json',
                ],
                CURLOPT_POSTFIELDS => json_encode($messages, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                CURLOPT_TIMEOUT => 3,
                CURLOPT_CONNECTTIMEOUT => 2,
            ]);
            @curl_exec($ch);
            curl_close($ch);
        } catch (\Throwable) {
            // Falha de push nunca interrompe o fluxo principal da API
        }
    }
}
