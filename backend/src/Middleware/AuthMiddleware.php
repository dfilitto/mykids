<?php

declare(strict_types=1);

namespace MyKids\Middleware;

use MyKids\Core\Database;
use MyKids\Core\Jwt;
use MyKids\Core\Request;
use MyKids\Core\Response;

final class AuthMiddleware
{
    /**
     * @param array<int, string> $allowedActorTypes ex.: ['guardian'], ['child'], ['guardian', 'child']
     */
    public static function require(array $allowedActorTypes = ['guardian', 'child']): callable
    {
        return static function (Request $request) use ($allowedActorTypes): void {
            $token = $request->bearerToken();
            if ($token === null) {
                Response::error('UNAUTHORIZED', 'Token de autenticacao nao informado.', 401);
            }

            $claims = Jwt::decode($token);
            if ($claims === null) {
                Response::error('INVALID_TOKEN', 'Token invalido ou expirado.', 401);
            }

            $actorType = (string) ($claims['actor_type'] ?? '');
            $familyId = (int) ($claims['family_id'] ?? 0);

            if (!in_array($actorType, $allowedActorTypes, true) || $familyId <= 0) {
                Response::error('FORBIDDEN', 'Voce nao tem permissao para acessar este recurso.', 403);
            }

            $pdo = Database::connection();

            if ($actorType === 'guardian') {
                $guardianId = (int) ($claims['guardian_id'] ?? 0);
                $stmt = $pdo->prepare(
                    'SELECT g.id, g.family_id, g.name, g.email, g.role, g.is_active,
                            (g.pin_hash IS NOT NULL) AS has_pin,
                            f.is_active AS family_active, f.timezone
                     FROM guardians g
                     INNER JOIN families f ON f.id = g.family_id
                     WHERE g.id = :id AND g.family_id = :family_id
                     LIMIT 1'
                );
                $stmt->execute([':id' => $guardianId, ':family_id' => $familyId]);
                $guardian = $stmt->fetch();

                if (!$guardian || !(bool) $guardian['is_active'] || !(bool) $guardian['family_active']) {
                    Response::error('UNAUTHORIZED', 'Conta do responsavel inativa ou inexistente.', 401);
                }

                $request->auth = [
                    'actor_type' => 'guardian',
                    'guardian_id' => (int) $guardian['id'],
                    'family_id' => (int) $guardian['family_id'],
                    'role' => (string) $guardian['role'],
                    'has_pin' => (bool) $guardian['has_pin'],
                    'timezone' => (string) $guardian['timezone'],
                    'is_shared_mode' => false,
                ];
                return;
            }

            if ($actorType === 'child') {
                $childId = (int) ($claims['child_id'] ?? 0);
                $codeVersion = (int) ($claims['code_version'] ?? 0);
                $isSharedMode = (bool) ($claims['shared_mode'] ?? false);

                $stmt = $pdo->prepare(
                    'SELECT c.id, c.family_id, c.name, c.nickname, c.code_version, c.is_active,
                            f.is_active AS family_active, f.timezone
                     FROM children c
                     INNER JOIN families f ON f.id = c.family_id
                     WHERE c.id = :id AND c.family_id = :family_id
                     LIMIT 1'
                );
                $stmt->execute([':id' => $childId, ':family_id' => $familyId]);
                $child = $stmt->fetch();

                if (!$child || !(bool) $child['is_active'] || !(bool) $child['family_active']) {
                    Response::error('UNAUTHORIZED', 'Perfil da crianca inativo ou inexistente.', 401);
                }

                if (!$isSharedMode && (int) $child['code_version'] !== $codeVersion) {
                    Response::error('CODE_REVOKED', 'O codigo de acesso foi atualizado pelo responsavel. Faca login novamente.', 401);
                }

                $request->auth = [
                    'actor_type' => 'child',
                    'child_id' => (int) $child['id'],
                    'family_id' => (int) $child['family_id'],
                    'guardian_id' => isset($claims['guardian_id']) ? (int) $claims['guardian_id'] : null,
                    'timezone' => (string) $child['timezone'],
                    'is_shared_mode' => $isSharedMode,
                ];
                return;
            }

            Response::error('FORBIDDEN', 'Perfil de acesso invalido.', 403);
        };
    }
}
