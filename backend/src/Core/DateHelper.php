<?php

declare(strict_types=1);

namespace MyKids\Core;

use DateTimeImmutable;
use DateTimeZone;

final class DateHelper
{
    public static function todayInTimezone(string $timezone): string
    {
        $tz = self::resolveTimezone($timezone);
        return (new DateTimeImmutable('now', $tz))->format('Y-m-d');
    }

    public static function nowIsoInTimezone(string $timezone): string
    {
        $tz = self::resolveTimezone($timezone);
        return (new DateTimeImmutable('now', $tz))->format(DATE_ATOM);
    }

    public static function resolveTimezone(string $timezone): DateTimeZone
    {
        try {
            return new DateTimeZone($timezone);
        } catch (\Throwable) {
            return new DateTimeZone('America/Sao_Paulo');
        }
    }
}
