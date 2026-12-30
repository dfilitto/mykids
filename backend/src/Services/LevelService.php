<?php

declare(strict_types=1);

namespace MyKids\Services;

final class LevelService
{
    /**
     * Formula RN05:
     * Nivel 1 inicia em 0 XP.
     * XP necessario para subir do nivel N para N+1 = 100 * N.
     * XP acumulado minimo para atingir o nivel L = 50 * L * (L - 1).
     */
    public static function xpThresholdForLevel(int $level): int
    {
        if ($level <= 1) {
            return 0;
        }
        return 50 * $level * ($level - 1);
    }

    /**
     * @return array{
     *   level: int,
     *   xp_total: int,
     *   current_level_min_xp: int,
     *   next_level_xp: int,
     *   xp_into_level: int,
     *   xp_needed_for_next: int,
     *   progress_percent: float
     * }
     */
    public static function progress(int $xpTotal): array
    {
        $xpTotal = max(0, $xpTotal);
        $level = 1;

        while ($xpTotal >= self::xpThresholdForLevel($level + 1)) {
            $level++;
        }

        $minXp = self::xpThresholdForLevel($level);
        $nextXp = self::xpThresholdForLevel($level + 1);
        $span = max(1, $nextXp - $minXp);
        $into = $xpTotal - $minXp;

        return [
            'level' => $level,
            'xp_total' => $xpTotal,
            'current_level_min_xp' => $minXp,
            'next_level_xp' => $nextXp,
            'xp_into_level' => $into,
            'xp_needed_for_next' => $nextXp - $xpTotal,
            'progress_percent' => round(($into / $span) * 100, 1),
        ];
    }

    public static function coinsToMoneyCents(int $coins, int $coinsPerBrl): int
    {
        $rate = max(1, $coinsPerBrl);
        return (int) round(($coins * 100) / $rate);
    }
}
