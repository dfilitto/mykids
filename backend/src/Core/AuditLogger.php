<?php

declare(strict_types=1);

namespace MyKids\Core;

use PDO;

final class AuditLogger
{
    /**
     * @param array<string, mixed>|null $metadata
     */
    public static function log(
        PDO $pdo,
        ?int $familyId,
        string $actorType,
        ?int $actorId,
        string $action,
        ?string $entityType = null,
        ?int $entityId = null,
        ?array $metadata = null
    ): void {
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO audit_logs (family_id, actor_type, actor_id, action, entity_type, entity_id, metadata)
                 VALUES (:family_id, :actor_type, :actor_id, :action, :entity_type, :entity_id, :metadata)'
            );
            $stmt->execute([
                ':family_id' => $familyId,
                ':actor_type' => $actorType,
                ':actor_id' => $actorId,
                ':action' => $action,
                ':entity_type' => $entityType,
                ':entity_id' => $entityId,
                ':metadata' => $metadata !== null ? json_encode($metadata, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null,
            ]);
        } catch (\Throwable) {
            // Auditoria nao deve interromper o fluxo principal do usuario
        }
    }
}
