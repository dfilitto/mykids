<?php

declare(strict_types=1);

namespace MyKids\Services;

use MyKids\Core\Env;
use RuntimeException;

final class PhotoStorageService
{
    private const ALLOWED_MIMES = [
        'image/jpeg' => 'jpg',
        'image/webp' => 'webp',
        'image/png' => 'png',
    ];

    public static function uploadsBaseDir(): string
    {
        return dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'uploads';
    }

    /**
     * Valida e salva foto enviada em base64 (JSON) para tarefa.
     *
     * @return array{relative_path: string, mime: string, size: int}
     */
    public static function storeBase64TaskPhoto(string $base64Input, int $familyId): array
    {
        return self::storeBase64InSubdir($base64Input, 'family_' . $familyId);
    }

    /**
     * Valida e salva foto de perfil enviada em base64 (JSON).
     *
     * @return array{relative_path: string, mime: string, size: int}
     */
    public static function storeBase64AvatarPhoto(string $base64Input, int $familyId): array
    {
        return self::storeBase64InSubdir($base64Input, 'avatars/family_' . $familyId);
    }

    /**
     * @return array{relative_path: string, mime: string, size: int}
     */
    private static function storeBase64InSubdir(string $base64Input, string $subDir): array
    {
        $clean = trim($base64Input);
        if (str_contains($clean, ',')) {
            $parts = explode(',', $clean, 2);
            $clean = trim($parts[1]);
        }

        $binary = base64_decode($clean, true);
        if ($binary === false || $binary === '') {
            throw new RuntimeException('Dados da foto em base64 invalidos.');
        }

        $size = strlen($binary);
        $maxBytes = Env::int('MAX_PHOTO_BYTES', 524288); // 512 KB padrao
        if ($size <= 0 || $size > $maxBytes) {
            $maxKb = (int) round($maxBytes / 1024);
            throw new RuntimeException("A foto deve ter no maximo {$maxKb} KB (envie em baixa resolucao).");
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = (string) $finfo->buffer($binary);
        if (!isset(self::ALLOWED_MIMES[$mime])) {
            throw new RuntimeException('Formato de imagem nao suportado. Use JPEG, WebP ou PNG.');
        }

        if (@getimagesizefromstring($binary) === false) {
            throw new RuntimeException('Os dados enviados nao correspondem a uma imagem valida.');
        }

        $ext = self::ALLOWED_MIMES[$mime];
        $targetDir = self::uploadsBaseDir() . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $subDir);

        if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true) && !is_dir($targetDir)) {
            throw new RuntimeException('Nao foi possivel criar o diretorio de armazenamento de fotos.');
        }

        $filename = bin2hex(random_bytes(16)) . '.' . $ext;
        $fullPath = $targetDir . DIRECTORY_SEPARATOR . $filename;

        if (@file_put_contents($fullPath, $binary) === false) {
            throw new RuntimeException('Nao foi possivel salvar a foto no servidor.');
        }

        return [
            'relative_path' => $subDir . '/' . $filename,
            'mime' => $mime,
            'size' => $size,
        ];
    }

    /**
     * Valida e salva a foto de perfil (responsavel ou crianca) em storage/uploads/avatars.
     *
     * @param array<string, mixed> $file Entrada de $_FILES['photo']
     * @return array{relative_path: string, mime: string, size: int}
     */
    public static function storeAvatarPhoto(array $file, int $familyId): array
    {
        return self::storeImageInSubdir($file, 'avatars/family_' . $familyId);
    }

    /**
     * Valida e salva a foto enviada via multipart/form-data em storage privado.
     *
     * @param array<string, mixed> $file Entrada de $_FILES['photo']
     * @return array{relative_path: string, mime: string, size: int}
     */
    public static function storeUploadedPhoto(array $file, int $familyId): array
    {
        return self::storeImageInSubdir($file, 'family_' . $familyId);
    }

    /**
     * @param array<string, mixed> $file
     * @return array{relative_path: string, mime: string, size: int}
     */
    private static function storeImageInSubdir(array $file, string $subDir): array
    {
        $error = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($error !== UPLOAD_ERR_OK) {
            throw new RuntimeException('Falha no envio da foto (codigo ' . $error . ').');
        }

        $tmpPath = (string) ($file['tmp_name'] ?? '');
        if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
            throw new RuntimeException('Arquivo de foto invalido.');
        }

        $size = (int) ($file['size'] ?? 0);
        $maxBytes = Env::int('MAX_PHOTO_BYTES', 524288); // 512 KB padrao
        if ($size <= 0 || $size > $maxBytes) {
            $maxKb = (int) round($maxBytes / 1024);
            throw new RuntimeException("A foto deve ter no maximo {$maxKb} KB (envie em baixa resolucao).");
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = (string) $finfo->file($tmpPath);
        if (!isset(self::ALLOWED_MIMES[$mime])) {
            throw new RuntimeException('Formato de imagem nao suportado. Use JPEG, WebP ou PNG.');
        }

        // Confirma assinatura real de imagem
        if (@getimagesize($tmpPath) === false) {
            throw new RuntimeException('O arquivo enviado nao e uma imagem valida.');
        }

        $ext = self::ALLOWED_MIMES[$mime];
        $targetDir = self::uploadsBaseDir() . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $subDir);

        if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true) && !is_dir($targetDir)) {
            throw new RuntimeException('Nao foi possivel criar o diretorio de armazenamento de fotos.');
        }

        $filename = bin2hex(random_bytes(16)) . '.' . $ext;
        $fullPath = $targetDir . DIRECTORY_SEPARATOR . $filename;

        if (!move_uploaded_file($tmpPath, $fullPath)) {
            throw new RuntimeException('Nao foi possivel salvar a foto no servidor.');
        }

        return [
            'relative_path' => $subDir . '/' . $filename,
            'mime' => $mime,
            'size' => $size,
        ];
    }

    /**
     * Remove fisicamente a foto do disco de forma segura.
     */
    public static function deletePhoto(?string $relativePath): bool
    {
        if ($relativePath === null || trim($relativePath) === '') {
            return false;
        }

        $fullPath = self::resolveSafePath($relativePath);
        if ($fullPath === null || !is_file($fullPath)) {
            return false;
        }

        return @unlink($fullPath);
    }

    /**
     * @return array{path: string, mime: string}|null
     */
    public static function locatePhoto(?string $relativePath): ?array
    {
        if ($relativePath === null || trim($relativePath) === '') {
            return null;
        }

        $fullPath = self::resolveSafePath($relativePath);
        if ($fullPath === null || !is_file($fullPath)) {
            return null;
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = (string) ($finfo->file($fullPath) ?: 'image/jpeg');

        return [
            'path' => $fullPath,
            'mime' => $mime,
        ];
    }

    private static function resolveSafePath(string $relativePath): ?string
    {
        $base = realpath(self::uploadsBaseDir());
        if ($base === false) {
            return null;
        }

        $normalized = ltrim(str_replace(['\\', '..'], ['/', ''], $relativePath), '/');
        $candidate = $base . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $normalized);
        $realCandidate = realpath($candidate);

        if ($realCandidate === false || !str_starts_with($realCandidate, $base)) {
            return null;
        }

        return $realCandidate;
    }
}
