<?php

declare(strict_types=1);

namespace MyKids\Controllers;

use MyKids\Core\AuditLogger;
use MyKids\Core\Database;
use MyKids\Core\Request;
use MyKids\Core\Response;
use MyKids\Core\Validator;
use MyKids\Services\LevelService;
use MyKids\Services\PushService;
use PDO;
use Throwable;

final class FinanceController
{
    public static function transactions(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $auth = $request->auth;
        $familyId = (int) $auth['family_id'];

        if ($auth['actor_type'] === 'child' && (int) $auth['child_id'] !== $childId) {
            Response::error('FORBIDDEN', 'Voce so pode visualizar o seu proprio extrato.', 403);
        }

        $pdo = Database::connection();
        $stmtChild = $pdo->prepare('SELECT id, coins_balance, coins_locked_goals FROM children WHERE id = :id AND family_id = :fid LIMIT 1');
        $stmtChild->execute([':id' => $childId, ':fid' => $familyId]);
        $child = $stmtChild->fetch();
        if (!$child) {
            Response::error('NOT_FOUND', 'Crianca nao encontrada.', 404);
        }

        $page = max(1, (int) ($request->query['page'] ?? 1));
        $limit = min(50, max(5, (int) ($request->query['limit'] ?? 20)));
        $offset = ($page - 1) * $limit;

        $stmtCount = $pdo->prepare('SELECT COUNT(*) FROM coin_transactions WHERE child_id = :cid AND family_id = :fid');
        $stmtCount->execute([':cid' => $childId, ':fid' => $familyId]);
        $total = (int) $stmtCount->fetchColumn();

        $stmt = $pdo->prepare(
            'SELECT id, type, amount, balance_after, reference_type, reference_id, description, created_at
             FROM coin_transactions
             WHERE child_id = :cid AND family_id = :fid
             ORDER BY id DESC
             LIMIT :limit OFFSET :offset'
        );
        $stmt->bindValue(':cid', $childId, PDO::PARAM_INT);
        $stmt->bindValue(':fid', $familyId, PDO::PARAM_INT);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        $items = [];
        foreach ($stmt->fetchAll() as $row) {
            $items[] = [
                'id' => (int) $row['id'],
                'type' => (string) $row['type'],
                'amount' => (int) $row['amount'],
                'balance_after' => (int) $row['balance_after'],
                'reference_type' => $row['reference_type'],
                'reference_id' => $row['reference_id'] !== null ? (int) $row['reference_id'] : null,
                'description' => (string) $row['description'],
                'created_at' => (string) $row['created_at'],
            ];
        }

        Response::json([
            'coins_balance' => (int) $child['coins_balance'],
            'coins_locked_goals' => (int) $child['coins_locked_goals'],
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'total_pages' => (int) ceil($total / $limit),
            ],
            'transactions' => $items,
        ]);
    }

    public static function grantBonus(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];

        $amount = (int) $request->input('coins_amount', 0);
        $description = Validator::cleanString($request->input('description', ''), 180);

        if ($amount < 1 || $amount > 10000) {
            Response::error('VALIDATION_ERROR', 'Informe uma quantidade de coins entre 1 e 10000.', 422);
        }
        if (mb_strlen($description, 'UTF-8') < 2) {
            $description = 'Bonus especial do responsavel';
        }

        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            $stmtChild = $pdo->prepare('SELECT id, coins_balance FROM children WHERE id = :id AND family_id = :fid FOR UPDATE');
            $stmtChild->execute([':id' => $childId, ':fid' => $familyId]);
            $child = $stmtChild->fetch();

            if (!$child) {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Crianca nao encontrada.', 404);
            }

            $newBalance = ((int) $child['coins_balance']) + $amount;
            $pdo->prepare('UPDATE children SET coins_balance = :bal WHERE id = :id')
                ->execute([':bal' => $newBalance, ':id' => $childId]);

            $pdo->prepare(
                'INSERT INTO coin_transactions
                 (family_id, child_id, type, amount, balance_after, reference_type, reference_id, description)
                 VALUES (:fid, :cid, "bonus_manual", :amount, :bal, "manual", :gid, :desc)'
            )->execute([
                ':fid' => $familyId,
                ':cid' => $childId,
                ':amount' => $amount,
                ':bal' => $newBalance,
                ':gid' => $guardianId,
                ':desc' => $description,
            ]);

            AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'bonus_granted', 'child', $childId, ['amount' => $amount]);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        PushService::notifyChild(
            $pdo,
            $childId,
            'Voce ganhou um bonus!',
            "+{$amount} coins: {$description}",
            ['type' => 'bonus_manual']
        );

        Response::json([
            'child_id' => $childId,
            'coins_added' => $amount,
            'new_coins_balance' => $newBalance,
        ], 201, 'Bonus creditado com sucesso.');
    }

    public static function listRedemptions(Request $request): void
    {
        $auth = $request->auth;
        $familyId = (int) $auth['family_id'];
        $pdo = Database::connection();

        $where = ['r.family_id = :family_id'];
        $params = [':family_id' => $familyId];

        if ($auth['actor_type'] === 'child') {
            $where[] = 'r.child_id = :child_id';
            $params[':child_id'] = (int) $auth['child_id'];
        } elseif (!empty($request->query['child_id'])) {
            $where[] = 'r.child_id = :child_id';
            $params[':child_id'] = (int) $request->query['child_id'];
        }

        if (!empty($request->query['status'])) {
            $statusFilter = trim((string) $request->query['status']);
            if (in_array($statusFilter, ['pending', 'approved', 'paid', 'rejected'], true)) {
                $where[] = 'r.status = :status';
                $params[':status'] = $statusFilter;
            }
        }

        $sql = 'SELECT r.*, c.name AS child_name, c.nickname AS child_nickname, c.avatar_key
                FROM redemption_requests r
                INNER JOIN children c ON c.id = r.child_id
                WHERE ' . implode(' AND ', $where) . '
                ORDER BY FIELD(r.status, "pending", "approved", "paid", "rejected"), r.created_at DESC
                LIMIT 100';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        $items = [];
        foreach ($stmt->fetchAll() as $row) {
            $items[] = [
                'id' => (int) $row['id'],
                'child_id' => (int) $row['child_id'],
                'child_name' => (string) ($row['child_nickname'] ?: $row['child_name']),
                'avatar_key' => (string) $row['avatar_key'],
                'coins_amount' => (int) $row['coins_amount'],
                'coins_per_brl_snapshot' => (int) $row['coins_per_brl_snapshot'],
                'money_amount_cents' => (int) $row['money_amount_cents'],
                'status' => (string) $row['status'],
                'child_note' => $row['child_note'],
                'guardian_note' => $row['guardian_note'],
                'reviewed_at' => $row['reviewed_at'],
                'paid_at' => $row['paid_at'],
                'created_at' => (string) $row['created_at'],
            ];
        }

        Response::json(['redemptions' => $items]);
    }

    public static function requestRedemption(Request $request): void
    {
        $auth = $request->auth;
        if (($auth['actor_type'] ?? '') !== 'child') {
            Response::error('FORBIDDEN', 'Apenas a crianca pode solicitar resgate de mesada.', 403);
        }

        $childId = (int) $auth['child_id'];
        $familyId = (int) $auth['family_id'];
        $coinsAmount = (int) $request->input('coins_amount', 0);
        $childNote = $request->input('child_note') !== null ? Validator::cleanString($request->input('child_note'), 200) : null;
        if ($childNote === '') {
            $childNote = null;
        }

        if ($coinsAmount <= 0) {
            Response::error('VALIDATION_ERROR', 'Informe uma quantidade valida de coins para resgatar.', 422);
        }

        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            $stmtFam = $pdo->prepare('SELECT coins_per_brl, min_redemption_coins FROM families WHERE id = :id LIMIT 1');
            $stmtFam->execute([':id' => $familyId]);
            $family = $stmtFam->fetch();

            $minCoins = (int) ($family['min_redemption_coins'] ?? 50);
            $coinsPerBrl = (int) ($family['coins_per_brl'] ?? 10);

            if ($coinsAmount < $minCoins) {
                $pdo->rollBack();
                Response::error(
                    'BELOW_MINIMUM_REDEMPTION',
                    "O minimo configurado pela familia para resgate e de {$minCoins} coins.",
                    422,
                    ['min_redemption_coins' => $minCoins]
                );
            }

            $stmtChild = $pdo->prepare('SELECT id, name, nickname, coins_balance FROM children WHERE id = :id AND family_id = :fid FOR UPDATE');
            $stmtChild->execute([':id' => $childId, ':fid' => $familyId]);
            $child = $stmtChild->fetch();

            if (!$child) {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Crianca nao encontrada.', 404);
            }

            $balance = (int) $child['coins_balance'];
            if ($coinsAmount > $balance) {
                $pdo->rollBack();
                Response::error('INSUFFICIENT_COINS', 'Saldo de coins insuficiente para este resgate.', 409, ['coins_balance' => $balance]);
            }

            $moneyCents = LevelService::coinsToMoneyCents($coinsAmount, $coinsPerBrl);
            $newBalance = $balance - $coinsAmount;

            $pdo->prepare('UPDATE children SET coins_balance = :bal WHERE id = :id')
                ->execute([':bal' => $newBalance, ':id' => $childId]);

            $stmtReq = $pdo->prepare(
                'INSERT INTO redemption_requests
                 (family_id, child_id, coins_amount, coins_per_brl_snapshot, money_amount_cents, status, child_note)
                 VALUES (:fid, :cid, :coins, :rate, :cents, "pending", :note)'
            );
            $stmtReq->execute([
                ':fid' => $familyId,
                ':cid' => $childId,
                ':coins' => $coinsAmount,
                ':rate' => $coinsPerBrl,
                ':cents' => $moneyCents,
                ':note' => $childNote,
            ]);
            $redemptionId = (int) $pdo->lastInsertId();

            $formattedMoney = 'R$ ' . number_format($moneyCents / 100, 2, ',', '.');
            $pdo->prepare(
                'INSERT INTO coin_transactions
                 (family_id, child_id, type, amount, balance_after, reference_type, reference_id, description)
                 VALUES (:fid, :cid, "redeem_request", :amount, :bal, "redemption_request", :ref_id, :desc)'
            )->execute([
                ':fid' => $familyId,
                ':cid' => $childId,
                ':amount' => -$coinsAmount,
                ':bal' => $newBalance,
                ':ref_id' => $redemptionId,
                ':desc' => "Pedido de resgate de mesada ({$formattedMoney})",
            ]);

            AuditLogger::log($pdo, $familyId, 'child', $childId, 'redemption_requested', 'redemption_request', $redemptionId, ['coins' => $coinsAmount, 'money_cents' => $moneyCents]);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        $displayName = $child['nickname'] ?: $child['name'];
        $formattedMoney = 'R$ ' . number_format($moneyCents / 100, 2, ',', '.');
        PushService::notifyFamilyGuardians(
            $pdo,
            $familyId,
            'Pedido de resgate de mesada!',
            "{$displayName} pediu para trocar {$coinsAmount} coins por {$formattedMoney}.",
            ['type' => 'redemption_requested', 'redemption_id' => $redemptionId]
        );

        Response::json([
            'id' => $redemptionId,
            'coins_amount' => $coinsAmount,
            'money_amount_cents' => $moneyCents,
            'status' => 'pending',
            'new_coins_balance' => $newBalance,
        ], 201, 'Pedido de resgate enviado para o responsavel!');
    }

    public static function reviewRedemption(Request $request): void
    {
        $redemptionId = (int) $request->param('redemptionId', 0);
        $familyId = (int) $request->auth['family_id'];
        $guardianId = (int) $request->auth['guardian_id'];

        $decision = strtolower(trim((string) $request->input('decision', '')));
        $guardianNote = $request->input('guardian_note') !== null
            ? Validator::cleanString($request->input('guardian_note'), 200)
            : null;
        if ($guardianNote === '') {
            $guardianNote = null;
        }

        if (!in_array($decision, ['approved', 'paid', 'rejected'], true)) {
            Response::error('VALIDATION_ERROR', 'Decisao invalida. Use approved, paid ou rejected.', 422);
        }

        $pdo = Database::connection();
        $childId = 0;
        $coinsAmount = 0;
        $moneyCents = 0;

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'SELECT * FROM redemption_requests WHERE id = :id AND family_id = :fid LIMIT 1 FOR UPDATE'
            );
            $stmt->execute([':id' => $redemptionId, ':fid' => $familyId]);
            $req = $stmt->fetch();

            if (!$req) {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Solicitacao de resgate nao encontrada.', 404);
            }

            $currentStatus = (string) $req['status'];
            if (in_array($currentStatus, ['paid', 'rejected'], true)) {
                $pdo->rollBack();
                Response::error('ALREADY_FINALIZED', 'Esta solicitacao ja foi finalizada.', 409);
            }

            if ($currentStatus === 'approved' && $decision === 'approved') {
                $pdo->rollBack();
                Response::error('ALREADY_APPROVED', 'Esta solicitacao ja esta aprovada.', 409);
            }

            $childId = (int) $req['child_id'];
            $coinsAmount = (int) $req['coins_amount'];
            $moneyCents = (int) $req['money_amount_cents'];

            if ($decision === 'rejected') {
                // Devolve coins ao saldo da crianca (RN06)
                $stmtChild = $pdo->prepare('SELECT coins_balance FROM children WHERE id = :id FOR UPDATE');
                $stmtChild->execute([':id' => $childId]);
                $balance = (int) $stmtChild->fetchColumn();
                $newBalance = $balance + $coinsAmount;

                $pdo->prepare('UPDATE children SET coins_balance = :bal WHERE id = :id')
                    ->execute([':bal' => $newBalance, ':id' => $childId]);

                $pdo->prepare(
                    'INSERT INTO coin_transactions
                     (family_id, child_id, type, amount, balance_after, reference_type, reference_id, description)
                     VALUES (:fid, :cid, "redeem_refund", :amount, :bal, "redemption_request", :ref_id, :desc)'
                )->execute([
                    ':fid' => $familyId,
                    ':cid' => $childId,
                    ':amount' => $coinsAmount,
                    ':bal' => $newBalance,
                    ':ref_id' => $redemptionId,
                    ':desc' => 'Estorno de pedido de resgate recusado',
                ]);
            }

            $paidAtSql = ($decision === 'paid') ? 'UTC_TIMESTAMP()' : 'paid_at';
            $pdo->prepare(
                "UPDATE redemption_requests
                 SET status = :status,
                     guardian_note = :note,
                     reviewed_by = :gid,
                     reviewed_at = UTC_TIMESTAMP(),
                     paid_at = {$paidAtSql}
                 WHERE id = :id"
            )->execute([
                ':status' => $decision,
                ':note' => $guardianNote,
                ':gid' => $guardianId,
                ':id' => $redemptionId,
            ]);

            AuditLogger::log($pdo, $familyId, 'guardian', $guardianId, 'redemption_' . $decision, 'redemption_request', $redemptionId);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        $formattedMoney = 'R$ ' . number_format($moneyCents / 100, 2, ',', '.');
        $pushMessages = [
            'approved' => ['Resgate aprovado!', "Seu pedido de {$formattedMoney} foi aprovado pelo responsavel."],
            'paid' => ['Mesada paga!', "Seu resgate de {$formattedMoney} foi marcado como pago!"],
            'rejected' => ['Resgate recusado', "Suas {$coinsAmount} coins voltaram para a sua carteira."],
        ];
        PushService::notifyChild($pdo, $childId, $pushMessages[$decision][0], $pushMessages[$decision][1], [
            'type' => 'redemption_' . $decision,
            'redemption_id' => $redemptionId,
        ]);

        Response::json([
            'id' => $redemptionId,
            'status' => $decision,
            'guardian_note' => $guardianNote,
        ], 200, 'Solicitacao de resgate atualizada.');
    }

    public static function listGoals(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $auth = $request->auth;
        $familyId = (int) $auth['family_id'];

        if ($auth['actor_type'] === 'child' && (int) $auth['child_id'] !== $childId) {
            Response::error('FORBIDDEN', 'Voce so pode visualizar o seu proprio cofrinho.', 403);
        }

        $pdo = Database::connection();
        $stmtChild = $pdo->prepare('SELECT coins_balance, coins_locked_goals FROM children WHERE id = :id AND family_id = :fid LIMIT 1');
        $stmtChild->execute([':id' => $childId, ':fid' => $familyId]);
        $child = $stmtChild->fetch();
        if (!$child) {
            Response::error('NOT_FOUND', 'Crianca nao encontrada.', 404);
        }

        $stmt = $pdo->prepare(
            'SELECT * FROM savings_goals
             WHERE child_id = :cid AND family_id = :fid
             ORDER BY FIELD(status, "active", "completed", "cancelled"), id DESC'
        );
        $stmt->execute([':cid' => $childId, ':fid' => $familyId]);

        $goals = [];
        foreach ($stmt->fetchAll() as $g) {
            $target = max(1, (int) $g['target_coins']);
            $saved = (int) $g['saved_coins'];
            $goals[] = [
                'id' => (int) $g['id'],
                'title' => (string) $g['title'],
                'icon_key' => (string) $g['icon_key'],
                'target_coins' => $target,
                'saved_coins' => $saved,
                'progress_percent' => min(100.0, round(($saved / $target) * 100, 1)),
                'can_complete' => ((string) $g['status'] === 'active' && $saved >= $target),
                'status' => (string) $g['status'],
                'completed_at' => $g['completed_at'],
                'created_at' => (string) $g['created_at'],
            ];
        }

        Response::json([
            'coins_balance' => (int) $child['coins_balance'],
            'coins_locked_goals' => (int) $child['coins_locked_goals'],
            'goals' => $goals,
        ]);
    }

    public static function createGoal(Request $request): void
    {
        $childId = (int) $request->param('childId', 0);
        $auth = $request->auth;
        $familyId = (int) $auth['family_id'];

        if ($auth['actor_type'] === 'child' && (int) $auth['child_id'] !== $childId) {
            Response::error('FORBIDDEN', 'Voce so pode criar metas no seu proprio cofrinho.', 403);
        }

        $title = Validator::cleanString($request->input('title', ''), 120);
        $iconKey = Validator::cleanString($request->input('icon_key', 'goal_piggy'), 40) ?: 'goal_piggy';
        $targetCoins = (int) $request->input('target_coins', 0);

        $errors = [];
        if (mb_strlen($title, 'UTF-8') < 2) {
            $errors['title'] = 'De um nome para a sua meta (minimo 2 caracteres).';
        }
        if ($targetCoins < 10 || $targetCoins > 100000) {
            $errors['target_coins'] = 'A meta deve estar entre 10 e 100000 coins.';
        }
        if ($errors !== []) {
            Response::error('VALIDATION_ERROR', 'Dados invalidos para a meta.', 422, $errors);
        }

        $pdo = Database::connection();
        $stmtCheck = $pdo->prepare('SELECT id FROM children WHERE id = :id AND family_id = :fid LIMIT 1');
        $stmtCheck->execute([':id' => $childId, ':fid' => $familyId]);
        if (!$stmtCheck->fetch()) {
            Response::error('NOT_FOUND', 'Crianca nao encontrada.', 404);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO savings_goals (family_id, child_id, title, icon_key, target_coins, saved_coins, status)
             VALUES (:fid, :cid, :title, :icon, :target, 0, "active")'
        );
        $stmt->execute([
            ':fid' => $familyId,
            ':cid' => $childId,
            ':title' => $title,
            ':icon' => $iconKey,
            ':target' => $targetCoins,
        ]);
        $goalId = (int) $pdo->lastInsertId();

        Response::json([
            'id' => $goalId,
            'title' => $title,
            'icon_key' => $iconKey,
            'target_coins' => $targetCoins,
            'saved_coins' => 0,
            'progress_percent' => 0.0,
            'status' => 'active',
        ], 201, 'Meta criada no cofrinho!');
    }

    public static function depositGoal(Request $request): void
    {
        self::moveGoalCoins($request, 'deposit');
    }

    public static function withdrawGoal(Request $request): void
    {
        self::moveGoalCoins($request, 'withdraw');
    }

    public static function completeGoal(Request $request): void
    {
        $goalId = (int) $request->param('goalId', 0);
        $auth = $request->auth;

        if (($auth['actor_type'] ?? '') !== 'child') {
            Response::error('FORBIDDEN', 'Apenas a crianca pode concluir sua meta.', 403);
        }

        $childId = (int) $auth['child_id'];
        $familyId = (int) $auth['family_id'];
        $pdo = Database::connection();

        $pdo->beginTransaction();
        try {
            $stmtGoal = $pdo->prepare(
                'SELECT * FROM savings_goals WHERE id = :id AND child_id = :cid AND family_id = :fid FOR UPDATE'
            );
            $stmtGoal->execute([':id' => $goalId, ':cid' => $childId, ':fid' => $familyId]);
            $goal = $stmtGoal->fetch();

            if (!$goal || (string) $goal['status'] !== 'active') {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Meta ativa nao encontrada.', 404);
            }

            $saved = (int) $goal['saved_coins'];
            $target = (int) $goal['target_coins'];
            if ($saved < $target) {
                $pdo->rollBack();
                Response::error('GOAL_NOT_REACHED', 'Voce ainda nao atingiu 100% desta meta.', 409);
            }

            $stmtChild = $pdo->prepare('SELECT coins_balance, coins_locked_goals FROM children WHERE id = :id FOR UPDATE');
            $stmtChild->execute([':id' => $childId]);
            $child = $stmtChild->fetch();

            $newBalance = ((int) $child['coins_balance']) + $saved;
            $newLocked = max(0, ((int) $child['coins_locked_goals']) - $saved);

            $pdo->prepare('UPDATE children SET coins_balance = :bal, coins_locked_goals = :locked WHERE id = :id')
                ->execute([':bal' => $newBalance, ':locked' => $newLocked, ':id' => $childId]);

            $pdo->prepare(
                'UPDATE savings_goals SET status = "completed", completed_at = UTC_TIMESTAMP() WHERE id = :id'
            )->execute([':id' => $goalId]);

            $pdo->prepare(
                'INSERT INTO coin_transactions
                 (family_id, child_id, type, amount, balance_after, reference_type, reference_id, description)
                 VALUES (:fid, :cid, "goal_withdraw", :amount, :bal, "savings_goal", :gid, :desc)'
            )->execute([
                ':fid' => $familyId,
                ':cid' => $childId,
                ':amount' => $saved,
                ':bal' => $newBalance,
                ':gid' => $goalId,
                ':desc' => 'Meta concluida e liberada: ' . $goal['title'],
            ]);

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        Response::json([
            'goal_id' => $goalId,
            'status' => 'completed',
            'released_coins' => $saved,
            'new_coins_balance' => $newBalance,
            'coins_locked_goals' => $newLocked,
        ], 200, 'Parabens! Meta concluida e coins liberadas na carteira.');
    }

    private static function moveGoalCoins(Request $request, string $direction): void
    {
        $goalId = (int) $request->param('goalId', 0);
        $auth = $request->auth;

        if (($auth['actor_type'] ?? '') !== 'child') {
            Response::error('FORBIDDEN', 'Apenas a crianca pode movimentar o proprio cofrinho.', 403);
        }

        $childId = (int) $auth['child_id'];
        $familyId = (int) $auth['family_id'];
        $amount = (int) $request->input('coins_amount', 0);

        if ($amount <= 0) {
            Response::error('VALIDATION_ERROR', 'Informe uma quantidade positiva de coins.', 422);
        }

        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            $stmtGoal = $pdo->prepare(
                'SELECT * FROM savings_goals WHERE id = :id AND child_id = :cid AND family_id = :fid FOR UPDATE'
            );
            $stmtGoal->execute([':id' => $goalId, ':cid' => $childId, ':fid' => $familyId]);
            $goal = $stmtGoal->fetch();

            if (!$goal || (string) $goal['status'] !== 'active') {
                $pdo->rollBack();
                Response::error('NOT_FOUND', 'Meta ativa nao encontrada.', 404);
            }

            $stmtChild = $pdo->prepare('SELECT coins_balance, coins_locked_goals FROM children WHERE id = :id FOR UPDATE');
            $stmtChild->execute([':id' => $childId]);
            $child = $stmtChild->fetch();

            $balance = (int) $child['coins_balance'];
            $locked = (int) $child['coins_locked_goals'];
            $saved = (int) $goal['saved_coins'];

            if ($direction === 'deposit') {
                if ($amount > $balance) {
                    $pdo->rollBack();
                    Response::error('INSUFFICIENT_COINS', 'Voce nao tem coins suficientes disponiveis na carteira.', 409);
                }
                $newBalance = $balance - $amount;
                $newLocked = $locked + $amount;
                $newSaved = $saved + $amount;
                $txType = 'goal_deposit';
                $txAmount = -$amount;
                $txDesc = 'Guardado no cofrinho: ' . $goal['title'];
            } else {
                if ($amount > $saved) {
                    $pdo->rollBack();
                    Response::error('INSUFFICIENT_GOAL_COINS', 'Valor maior do que o guardado nesta meta.', 409);
                }
                $newBalance = $balance + $amount;
                $newLocked = max(0, $locked - $amount);
                $newSaved = $saved - $amount;
                $txType = 'goal_withdraw';
                $txAmount = $amount;
                $txDesc = 'Retirado do cofrinho: ' . $goal['title'];
            }

            $pdo->prepare('UPDATE children SET coins_balance = :bal, coins_locked_goals = :locked WHERE id = :id')
                ->execute([':bal' => $newBalance, ':locked' => $newLocked, ':id' => $childId]);

            $pdo->prepare('UPDATE savings_goals SET saved_coins = :saved WHERE id = :id')
                ->execute([':saved' => $newSaved, ':id' => $goalId]);

            $pdo->prepare(
                'INSERT INTO coin_transactions
                 (family_id, child_id, type, amount, balance_after, reference_type, reference_id, description)
                 VALUES (:fid, :cid, :type, :amount, :bal, "savings_goal", :gid, :desc)'
            )->execute([
                ':fid' => $familyId,
                ':cid' => $childId,
                ':type' => $txType,
                ':amount' => $txAmount,
                ':bal' => $newBalance,
                ':gid' => $goalId,
                ':desc' => $txDesc,
            ]);

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        $target = max(1, (int) $goal['target_coins']);

        Response::json([
            'goal_id' => $goalId,
            'saved_coins' => $newSaved,
            'target_coins' => $target,
            'progress_percent' => min(100.0, round(($newSaved / $target) * 100, 1)),
            'new_coins_balance' => $newBalance,
            'coins_locked_goals' => $newLocked,
        ], 200, $direction === 'deposit' ? 'Coins guardadas no cofrinho!' : 'Coins devolvidas para sua carteira!');
    }
}
