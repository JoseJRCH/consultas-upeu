<?php
declare(strict_types=1);

function normalizarTelefonoPeru(string $telefono): string
{
    $n = preg_replace('/\D+/', '', $telefono);

    if (strlen($n) === 9) {
        return '51' . $n;
    }

    if (strlen($n) === 11 && str_starts_with($n, '51')) {
        return $n;
    }

    return $n;
}