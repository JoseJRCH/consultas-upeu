<?php
declare(strict_types=1);

function json_response(bool $ok, string $mensaje, $data = null, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    echo json_encode([
        'ok' => $ok,
        'mensaje' => $mensaje,
        'data' => $data
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

function limpiarBom(string $texto): string
{
    return preg_replace('/^\xEF\xBB\xBF/', '', $texto) ?? $texto;
}

function limpiarValorCsv(string $texto): string
{
    $texto = trim(limpiarBom($texto));
    $texto = preg_replace('/^"(.*)"$/', '$1', $texto) ?? $texto;
    $texto = preg_replace('/^[“](.*)[”]$/u', '$1', $texto) ?? $texto;
    $texto = preg_replace('/\s+/', ' ', $texto) ?? $texto;
    return trim($texto);
}

function normalizarDni(string $dni): string
{
    return preg_replace('/\D+/', '', trim($dni)) ?? '';
}

function normalizarTexto(string $texto): string
{
    $texto = mb_strtolower(trim($texto), 'UTF-8');
    $texto = preg_replace('/\s+/', ' ', $texto) ?? $texto;
    return $texto;
}

function pickPhone(array $row): string
{
    $candidatos = [
        $row['telefono'] ?? '',
        $row['celular'] ?? '',
        $row['telefono1'] ?? '',
        $row['phone'] ?? '',
    ];

    foreach ($candidatos as $valor) {
        $valor = preg_replace('/\D+/', '', (string)$valor) ?? '';
        if ($valor !== '') {
            return $valor;
        }
    }

    return '';
}