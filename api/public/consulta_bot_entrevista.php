<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');

function bot_json(bool $ok, string $mensaje, array $data = [], int $status = 200): void
{
    http_response_code($status);

    echo json_encode([
        'ok' => $ok,
        'mensaje' => $mensaje,
        'message' => $mensaje,
        'reply' => $mensaje,
        'data' => $data
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

function limpiar_dni_bot(?string $dni): string
{
    return preg_replace('/\D+/', '', (string)$dni) ?? '';
}

function tiene_valor_bot(?string $valor): bool
{
    return trim((string)$valor) !== '';
}

function respuesta_bot_postulante(array $p): string
{
    $link = 'https://consultas-admision.upeu.edu.pe/page/citas_psicologicas/';

    $nombre = trim((string)($p['nombre'] ?? 'postulante'));

    $tienePrimera = tiene_valor_bot($p['fecha1'] ?? '');
    $tieneSegunda = tiene_valor_bot($p['fecha2'] ?? '');

    if ($tienePrimera && $tieneSegunda) {
        return "Hola {$nombre}. Encontramos su registro en Admisión UPeU Juliaca.\n\nUsted tiene entrevistas programadas.\n\nConsulte fecha, hora y lugar con su DNI aquí:\n{$link}";
    }

    if ($tienePrimera) {
        return "Hola {$nombre}. Encontramos su registro en Admisión UPeU Juliaca.\n\nUsted tiene una entrevista programada.\n\nConsulte fecha, hora y lugar con su DNI aquí:\n{$link}";
    }

    if ($tieneSegunda) {
        return "Hola {$nombre}. Encontramos su registro en Admisión UPeU Juliaca.\n\nUsted tiene una segunda entrevista programada.\n\nConsulte fecha, hora y lugar con su DNI aquí:\n{$link}";
    }

    return "Hola {$nombre}. Encontramos su registro en Admisión UPeU Juliaca, pero su entrevista aún figura en proceso de programación.\n\nPuede verificar nuevamente más tarde con su DNI aquí:\n{$link}";
}

try {
    $input = json_decode(file_get_contents('php://input'), true);

    $dni = '';

    if (is_array($input) && isset($input['dni'])) {
        $dni = limpiar_dni_bot((string)$input['dni']);
    }

    if ($dni === '') {
        $dni = limpiar_dni_bot($_GET['dni'] ?? '');
    }

    if ($dni === '' || strlen($dni) < 7 || strlen($dni) > 8) {
        bot_json(false, 'Ingrese un DNI válido de 8 dígitos.', [
            'estado' => 'DNI_INVALIDO',
            'dni_recibido' => $dni
        ], 200);
    }

    if (strlen($dni) === 7) {
        $dni = '0' . $dni;
    }

    $pdo = DB::conn();

    $stmt = $pdo->prepare("
        SELECT
            id,
            dni,
            nombre,
            carrera,
            sede,
            fecha1,
            hora1,
            lugar1,
            psicologo1,
            fecha2,
            hora2,
            lugar2,
            psicologo2,
            estado_registro
        FROM postulantes
        WHERE dni = ?
          AND estado_registro = 'ACTIVO'
        ORDER BY id DESC
        LIMIT 1
    ");

    $stmt->execute([$dni]);
    $postulante = $stmt->fetch();

    if (!$postulante) {
        bot_json(true, "No encontramos una entrevista programada para el DNI {$dni}.\n\nVerifique que el DNI esté correctamente escrito. Si el problema continúa, comuníquese con la Oficina de Admisión UPeU Juliaca indicando su DNI, nombres y carrera.", [
            'estado' => 'NO_ENCONTRADO',
            'dni' => $dni
        ]);
    }

    $mensaje = respuesta_bot_postulante($postulante);

    bot_json(true, $mensaje, [
        'estado' => 'ENCONTRADO',
        'dni' => $postulante['dni'],
        'nombre' => $postulante['nombre'],
        'carrera' => $postulante['carrera'],
        'sede' => $postulante['sede'],
        'tiene_primera' => tiene_valor_bot($postulante['fecha1'] ?? ''),
        'tiene_segunda' => tiene_valor_bot($postulante['fecha2'] ?? '')
    ]);
} catch (Throwable $e) {
    bot_json(false, 'En este momento no se pudo consultar la información. Intente nuevamente en unos minutos.', [
        'estado' => 'ERROR',
        'detalle' => $e->getMessage()
    ], 200);
}