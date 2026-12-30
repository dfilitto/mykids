<?php

declare(strict_types=1);

namespace MyKids\Core;

final class Response
{
    public static function json(mixed $data = null, int $status = 200, ?string $message = null): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');

        $payload = [
            'success' => true,
            'data' => $data,
        ];

        if ($message !== null) {
            $payload['message'] = $message;
        }

        echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    /**
     * @param array<string, mixed> $details
     */
    public static function error(string $code, string $message, int $status = 400, array $details = []): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');

        $error = [
            'code' => $code,
            'message' => $message,
        ];

        if ($details !== []) {
            $error['details'] = $details;
        }

        echo json_encode([
            'success' => false,
            'error' => $error,
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }
}
