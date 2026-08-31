<?php
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/state.php';

/**
 * Plantillas y validación de fechas para entrevistas.
 * Importante:
 * - NO redeclarar paso1Programado() ni paso2Programado(), porque ya existen en state.php.
 * - Las fechas se validan con zona horaria de Perú.
 */

function tzPeru(): DateTimeZone
{
    return new DateTimeZone('America/Lima');
}

function textoLimpioMsg(?string $valor): string
{
    return trim((string)$valor);
}

function parseFechaEntrevista(?string $fecha): ?DateTimeImmutable
{
    $fecha = textoLimpioMsg($fecha);

    if ($fecha === '') {
        return null;
    }

    $fecha = str_replace(['-', '.'], '/', $fecha);
    $tz = tzPeru();

    $formatos = [
        'Y/m/d',
        'd/m/Y',
        'j/n/Y',
        'd/m/y',
        'j/n/y',
    ];

    foreach ($formatos as $formato) {
        $dt = DateTimeImmutable::createFromFormat('!' . $formato, $fecha, $tz);

        if ($dt instanceof DateTimeImmutable) {
            $errores = DateTimeImmutable::getLastErrors();

            if ($errores === false || ($errores['warning_count'] === 0 && $errores['error_count'] === 0)) {
                return $dt->setTime(0, 0);
            }
        }
    }

    return null;
}

function fechaNormalizada(?string $fecha): ?string
{
    $dt = parseFechaEntrevista($fecha);

    return $dt ? $dt->format('Y-m-d') : null;
}

function fechaValidaFutura(?string $fecha): bool
{
    $dt = parseFechaEntrevista($fecha);

    if (!$dt) {
        return false;
    }

    $hoy = new DateTimeImmutable('today', tzPeru());

    return $dt >= $hoy;
}

function fechaIgual(?string $fecha, string $fechaObjetivo): bool
{
    $a = fechaNormalizada($fecha);
    $b = fechaNormalizada($fechaObjetivo);

    return $a !== null && $b !== null && $a === $b;
}

function nombrePostulanteMsg(array $r): string
{
    $nombre = textoLimpioMsg($r['nombre'] ?? '');

    return $nombre !== '' ? $nombre : 'postulante';
}

function mensajeWhatsAppCorto(string $nombre, string $texto): string
{
    $link = 'https://consultas-admision.upeu.edu.pe/page/citas_psicologicas/';

    return "Hola {$nombre}. {$texto}\n\nConsulte con su DNI aquí:\n{$link}";
}

/**
 * Plantilla corta para WhatsApp / BuilderBot.
 */
function plantillaSegunEstadoProfesional(array $r): array
{
    $nombre = nombrePostulanteMsg($r);

    $p1 = paso1Programado($r) && fechaValidaFutura($r['fecha1'] ?? '');
    $p2 = paso2Programado($r) && fechaValidaFutura($r['fecha2'] ?? '');

    if (!$p1 && !$p2) {
        return [
            'enviar' => false,
            'motivo' => 'No se envió porque no existe entrevista vigente o la fecha ya pasó.',
        ];
    }

    if ($p1 && $p2) {
        return [
            'enviar' => true,
            'tipo' => 'AMBAS_ENTREVISTAS',
            'titulo' => 'Entrevistas programadas',
            'mensaje' => mensajeWhatsAppCorto(
                $nombre,
                'Admisión UPeU Juliaca le informa que tiene entrevistas programadas.'
            ),
        ];
    }

    if ($p2) {
        return [
            'enviar' => true,
            'tipo' => 'SEGUNDA_ENTREVISTA',
            'titulo' => 'Segunda entrevista programada',
            'mensaje' => mensajeWhatsAppCorto(
                $nombre,
                'Admisión UPeU Juliaca le informa que tiene programada su segunda entrevista.'
            ),
        ];
    }

    return [
        'enviar' => true,
        'tipo' => 'PRIMERA_ENTREVISTA',
        'titulo' => 'Primera entrevista programada',
        'mensaje' => mensajeWhatsAppCorto(
            $nombre,
            'Admisión UPeU Juliaca le informa que tiene programada su primera entrevista.'
        ),
    ];
}

/**
 * Compatibilidad con el importador antiguo.
 * Esta función se usa en importar_csv_mysql.php.
 */
function plantillaSegunEstado(array $r): array
{
    $payload = plantillaSegunEstadoProfesional($r);

    if (($payload['enviar'] ?? false) === true) {
        return [
            'titulo' => $payload['titulo'],
            'mensaje' => $payload['mensaje'],
        ];
    }

    return [
        'titulo' => 'Entrevista pendiente',
        'mensaje' => "Hola " . nombrePostulanteMsg($r) . ". Su entrevista aún se encuentra en proceso de programación.",
    ];
}

/**
 * Plantillas de correo conservadas para no romper importaciones anteriores.
 */
function emailPrimeraProgramada(array $r): array
{
    return [
        'subject' => 'Primera entrevista programada',
        'body' => "Estimado(a) {$r['nombre']}:\n\nSe le informa que ya tiene programada su primera entrevista.\n\nFecha: {$r['fecha1']}\nHora: {$r['hora1']}\nLugar: {$r['lugar1']}\nEncargado(a): {$r['psicologo1']}\n\nAtentamente,\nAdmisión UPeU Juliaca"
    ];
}

function emailSegundaProgramada(array $r): array
{
    return [
        'subject' => 'Segunda entrevista programada',
        'body' => "Estimado(a) {$r['nombre']}:\n\nSe le informa que ya tiene programada su segunda entrevista.\n\nFecha: {$r['fecha2']}\nHora: {$r['hora2']}\nLugar: {$r['lugar2']}\nEncargado(a): {$r['psicologo2']}\n\nAtentamente,\nAdmisión UPeU Juliaca"
    ];
}

function emailAmbasProgramadas(array $r): array
{
    return [
        'subject' => 'Entrevistas programadas',
        'body' => "Estimado(a) {$r['nombre']}:\n\nSe le informa que ya tiene programadas sus entrevistas.\n\nPrimera entrevista:\nFecha: {$r['fecha1']}\nHora: {$r['hora1']}\nLugar: {$r['lugar1']}\nEncargado(a): {$r['psicologo1']}\n\nSegunda entrevista:\nFecha: {$r['fecha2']}\nHora: {$r['hora2']}\nLugar: {$r['lugar2']}\nEncargado(a): {$r['psicologo2']}\n\nAtentamente,\nAdmisión UPeU Juliaca"
    ];
}

function emailSegunEstado(array $r): array
{
    $estado = estadoProgramacion($r);

    return match ($estado) {
        'AMBAS_PROGRAMADAS' => emailAmbasProgramadas($r),
        'SEGUNDA_PROGRAMADA' => emailSegundaProgramada($r),
        'PRIMERA_PROGRAMADA' => emailPrimeraProgramada($r),
        default => [
            'subject' => 'Entrevista pendiente',
            'body' => "Estimado(a) {$r['nombre']}:\n\nSu entrevista aún se encuentra en proceso de programación.\n\nAtentamente,\nAdmisión UPeU Juliaca"
        ],
    };
}