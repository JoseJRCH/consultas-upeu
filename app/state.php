<?php
declare(strict_types=1);

function tieneDato($v): bool {
    return trim((string)$v) !== '';
}

function textoContiene($txt, array $words): bool {
    $t = normalizarTexto((string)$txt);
    foreach ($words as $w) {
        if (str_contains($t, normalizarTexto($w))) {
            return true;
        }
    }
    return false;
}

function paso1Programado(array $r): bool {
    return tieneDato($r['fecha1'] ?? '') && tieneDato($r['hora1'] ?? '');
}

function paso2Programado(array $r): bool {
    return tieneDato($r['fecha2'] ?? '') && tieneDato($r['hora2'] ?? '');
}

function paso1Completado(array $r): bool {
    return textoContiene($r['condicion1'] ?? '', ['apto', 'condicional']);
}

function paso2Completado(array $r): bool {
    return textoContiene($r['condicion2'] ?? '', ['apto', 'completo', 'completado']);
}

function estadoProgramacion(array $r): string {
    $p1Prog = paso1Programado($r);
    $p2Prog = paso2Programado($r);
    $p1Comp = paso1Completado($r);
    $p2Comp = paso2Completado($r);

    if ($p1Comp && $p2Comp) return 'PROCESO_COMPLETADO';
    if ($p1Prog && $p2Prog && !$p1Comp && !$p2Comp) return 'AMBAS_PROGRAMADAS';
    if ($p2Comp) return 'SEGUNDA_COMPLETADA';
    if ($p2Prog) return 'SEGUNDA_PROGRAMADA';
    if ($p1Comp) return 'PRIMERA_COMPLETADA';
    if ($p1Prog) return 'PRIMERA_PROGRAMADA';
    if (!$p1Prog && !$p2Prog && !$p1Comp && !$p2Comp) return 'SIN_PROGRAMACION';
    return 'PROCESO_EN_CURSO';
}

function estadoLabel(string $estado): string {
    return match ($estado) {
        'SIN_PROGRAMACION' => 'Sin programación',
        'PRIMERA_PROGRAMADA' => 'Primera programada',
        'PRIMERA_COMPLETADA' => 'Primera completada',
        'SEGUNDA_PROGRAMADA' => 'Segunda programada',
        'SEGUNDA_COMPLETADA' => 'Segunda completada',
        'AMBAS_PROGRAMADAS' => 'Ambas programadas',
        'PROCESO_COMPLETADO' => 'Proceso completado',
        default => 'Proceso en curso',
    };
}