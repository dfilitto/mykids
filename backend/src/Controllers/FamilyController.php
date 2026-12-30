<?php

declare(strict_types=1);

namespace MyKids\Controllers;

use MyKids\Core\AuditLogger;
use MyKids\Core\Database;
use MyKids\Core\DateHelper;
use MyKids\Core\Request;
use MyKids\Core\Response;
use MyKids\Core\Validator;

final class FamilyController
{
    public static function show(Request $request): void
    {
        $familyId = (int) $request->auth['family_id'];
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            'SELECT id, name, timezone, currency_code, coins_per_brl, min_redemption_coins, plan_code, created_at
             FROM families WHERE id = :id LIMIT 1'
        );
        $stmt->execute([':id' => $familyId]);
        $family = $stmt->fetch();

        if (!$family) {
            Response::error('NOT_FOUND', 'Familia nao encontrada.', 404);
        }

        $timezone = (string) $family['timezone'];

        Response::json([
            'id' => (int) $family['id'],
            'name' => (string) $family['name'],
            'timezone' => $timezone,
            'currency_code' => (string) $family['currency_code'],
            'coins_per_brl' => (int) $family['coins_per_brl'],
            'min_redemption_coins' => (int) $family['min_redemption_coins'],
            'plan_code' => (string) $family['plan_code'],
            'server_today' => DateHelper::todayInTimezone($timezone),
            'created_at' => (string) $family['created_at'],
        ]);
    }

    public static function update(Request $request): void
    {
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];

        $fields = [];
        $params = [':id' => $familyId];
        $errors = [];

        if (array_key_exists('name', $request->body)) {
            $name = Validator::cleanString($request->input('name'), 120);
            if (mb_strlen($name, 'UTF-8') < 2) {
                $errors['name'] = 'Nome da familia deve ter ao menos 2 caracteres.';
            } else {
                $fields[] = 'name = :name';
                $params[':name'] = $name;
            }
        }

        if (array_key_exists('timezone', $request->body)) {
            $timezone = Validator::cleanString($request->input('timezone'), 64);
            if (!Validator::isValidTimezone($timezone)) {
                $errors['timezone'] = 'Fuso horario invalido (ex.: America/Sao_Paulo).';
            } else {
                $fields[] = 'timezone = :timezone';
                $params[':timezone'] = $timezone;
            }
        }

        if (array_key_exists('coins_per_brl', $request->body)) {
            $coinsPerBrl = (int) $request->input('coins_per_brl');
            if ($coinsPerBrl < 1 || $coinsPerBrl > 10000) {
                $errors['coins_per_brl'] = 'A taxa de conversao deve estar entre 1 e 10000 coins por real.';
            } else {
                $fields[] = 'coins_per_brl = :coins_per_brl';
                $params[':coins_per_brl'] = $coinsPerBrl;
            }
        }

        if (array_key_exists('min_redemption_coins', $request->body)) {
            $minRedemption = (int) $request->input('min_redemption_coins');
            if ($minRedemption < 1 || $minRedemption > 100000) {
                $errors['min_redemption_coins'] = 'O minimo para resgate deve estar entre 1 e 100000 coins.';
            } else {
                $fields[] = 'min_redemption_coins = :min_redemption_coins';
                $params[':min_redemption_coins'] = $minRedemption;
            }
        }

        if ($errors !== []) {
            Response::error('VALIDATION_ERROR', 'Dados invalidos ao atualizar familia.', 422, $errors);
        }

        if ($fields === []) {
            Response::error('NO_CHANGES', 'Nenhum campo valido informado para atualizacao.', 400);
        }

        $pdo = Database::connection();
        $sql = 'UPDATE families SET ' . implode(', ', $fields) . ' WHERE id = :id';
        $pdo->prepare($sql)->execute($params);

        AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'family_updated', 'family', $familyId, $request->body);

        self::show($request);
    }
}
