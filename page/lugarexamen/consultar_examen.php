<?php
declare(strict_types=1);

/*
|--------------------------------------------------------------------------
| Ubicación del archivo
|--------------------------------------------------------------------------
|
| /page/lugarexamen/consultar_examen.php
|
| Base privada:
| /data_privada/lugarexamencvs.csv
|
|--------------------------------------------------------------------------
*/

const CSV_FILENAME = 'lugarexamencvs.csv';
const CSV_DELIMITER = ';';
const MAX_RESULTS = 10;
const MAX_REQUEST_BYTES = 2048;
const RATE_LIMIT = 25;
const RATE_WINDOW_SECONDS = 300;

$isHttps =
    (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (isset($_SERVER['HTTP_X_FORWARDED_PROTO'])
        && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');

session_name('upeu_exam_lookup');

session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $isHttps,
    'httponly' => true,
    'samesite' => 'Strict',
]);

session_start();

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex, nofollow, noarchive');

function respond(int $status, array $payload): void
{
    http_response_code($status);

    echo json_encode(
        $payload,
        JSON_UNESCAPED_UNICODE
        | JSON_UNESCAPED_SLASHES
        | JSON_INVALID_UTF8_SUBSTITUTE
    );

    exit;
}

function normalizeText($value): string
{
    $text = trim((string) $value);
    $text = preg_replace('/\s+/u', ' ', $text);

    return $text !== null ? $text : trim((string) $value);
}

function normalizeDni($value): string
{
    $dni = preg_replace('/\D+/', '', (string) $value);
    $dni = $dni !== null ? $dni : '';

    if (strlen($dni) === 7) {
        $dni = '0' . $dni;
    }

    return $dni;
}

function normalizeHeader(string $header): string
{
    $clean = preg_replace('/^\xEF\xBB\xBF/', '', trim($header));
    $header = $clean !== null ? $clean : trim($header);

    $ascii = iconv(
        'UTF-8',
        'ASCII//TRANSLIT//IGNORE',
        $header
    );

    if ($ascii !== false) {
        $header = $ascii;
    }

    $header = strtolower($header);

    $clean = preg_replace(
        '/[^a-z0-9]+/',
        '_',
        $header
    );

    $header = $clean !== null ? $clean : '';

    return trim($header, '_');
}

function firstValue(array $row, array $keys): string
{
    foreach ($keys as $key) {
        $value = normalizeText(
            isset($row[$key]) ? $row[$key] : ''
        );

        if ($value !== '') {
            return $value;
        }
    }

    return '';
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');

    respond(405, [
        'ok' => false,
        'message' => 'Método no permitido.',
    ]);
}

$fetchSite = strtolower(
    isset($_SERVER['HTTP_SEC_FETCH_SITE'])
        ? (string) $_SERVER['HTTP_SEC_FETCH_SITE']
        : ''
);

if (
    $fetchSite !== ''
    && !in_array(
        $fetchSite,
        ['same-origin', 'same-site', 'none'],
        true
    )
) {
    respond(403, [
        'ok' => false,
        'message' => 'Solicitud no autorizada.',
    ]);
}

$now = time();

$rate = isset($_SESSION['exam_lookup_rate'])
    ? $_SESSION['exam_lookup_rate']
    : [
        'started_at' => $now,
        'count' => 0,
    ];

if (
    ($now - (int) $rate['started_at'])
    >= RATE_WINDOW_SECONDS
) {
    $rate = [
        'started_at' => $now,
        'count' => 0,
    ];
}

$rate['count'] = (int) $rate['count'] + 1;
$_SESSION['exam_lookup_rate'] = $rate;

if ($rate['count'] > RATE_LIMIT) {
    respond(429, [
        'ok' => false,
        'message' =>
            'Se realizaron demasiadas consultas. Intente nuevamente en unos minutos.',
    ]);
}

$contentType = strtolower(
    isset($_SERVER['CONTENT_TYPE'])
        ? (string) $_SERVER['CONTENT_TYPE']
        : ''
);

if (strpos($contentType, 'application/json') !== 0) {
    respond(415, [
        'ok' => false,
        'message' => 'Formato de solicitud no permitido.',
    ]);
}

$rawBody = file_get_contents('php://input');

if (
    $rawBody === false
    || $rawBody === ''
    || strlen($rawBody) > MAX_REQUEST_BYTES
) {
    respond(400, [
        'ok' => false,
        'message' => 'Solicitud inválida.',
    ]);
}

$data = json_decode($rawBody, true);

if (
    json_last_error() !== JSON_ERROR_NONE
    || !is_array($data)
) {
    respond(400, [
        'ok' => false,
        'message' => 'Solicitud inválida.',
    ]);
}

if (
    normalizeText(
        isset($data['website'])
            ? $data['website']
            : ''
    ) !== ''
) {
    respond(200, [
        'ok' => true,
        'found' => false,
        'records' => [],
    ]);
}

$dni = normalizeDni(
    isset($data['dni']) ? $data['dni'] : ''
);

if (!preg_match('/^\d{8}$/', $dni)) {
    respond(422, [
        'ok' => false,
        'message' =>
            'Ingrese un DNI válido de 8 dígitos.',
    ]);
}

$projectRoot = dirname(__DIR__, 2);

$privateDirectoryPath =
    $projectRoot
    . DIRECTORY_SEPARATOR
    . 'data_privada';

$csvPath =
    $privateDirectoryPath
    . DIRECTORY_SEPARATOR
    . CSV_FILENAME;

$realPrivateDirectory =
    realpath($privateDirectoryPath);

$realCsvPath =
    realpath($csvPath);

if (
    $realPrivateDirectory === false
    || $realCsvPath === false
    || strpos(
        $realCsvPath,
        $realPrivateDirectory . DIRECTORY_SEPARATOR
    ) !== 0
    || !is_file($realCsvPath)
    || !is_readable($realCsvPath)
) {
    error_log(
        'No se pudo leer el CSV privado: '
        . $csvPath
    );

    respond(503, [
        'ok' => false,
        'message' =>
            'La programación no está disponible temporalmente.',
    ]);
}

$handle = fopen($realCsvPath, 'rb');

if ($handle === false) {
    respond(503, [
        'ok' => false,
        'message' =>
            'La programación no está disponible temporalmente.',
    ]);
}

$rawHeaders = fgetcsv(
    $handle,
    0,
    CSV_DELIMITER
);

if (
    !is_array($rawHeaders)
    || count($rawHeaders) === 0
) {
    fclose($handle);

    respond(500, [
        'ok' => false,
        'message' =>
            'La base de datos tiene un formato inválido.',
    ]);
}

$headers = array_map(
    'normalizeHeader',
    $rawHeaders
);

if (!in_array('dni', $headers, true)) {
    fclose($handle);

    respond(500, [
        'ok' => false,
        'message' =>
            'La base de datos no contiene la columna DNI.',
    ]);
}

$records = [];
$seen = [];

while (
    ($csvRow = fgetcsv(
        $handle,
        0,
        CSV_DELIMITER
    )) !== false
) {
    if (count($csvRow) !== count($headers)) {
        continue;
    }

    $row = array_combine(
        $headers,
        $csvRow
    );

    if (!is_array($row)) {
        continue;
    }

    if (
        normalizeDni(
            isset($row['dni'])
                ? $row['dni']
                : ''
        ) !== $dni
    ) {
        continue;
    }

    $record = [
        'nombre' => firstValue($row, [
            'nombre',
            'nombres',
            'apellidos_y_nombres',
            'nombre_completo',
            'postulante',
        ]),

        'carrera' => firstValue($row, [
            'carrera',
            'escuela',
            'programa',
        ]),

        'turno' => firstValue($row, [
            'turno',
        ]),

        'lugar' => firstValue($row, [
            'lugar',
            'sede_examen',
            'ubicacion',
        ]),

        'aula' => firstValue($row, [
            'aula',
            'laboratorio',
            'lab',
            'salon',
        ]),

        'fecha' => firstValue($row, [
            'fecha',
            'fecha_examen',
        ]),

        'hora' => firstValue($row, [
            'hora',
            'hora_examen',
        ]),

        'pabellon' => firstValue($row, [
            'pabellon',
            'edificio',
        ]),

        'imagen_referencia' => firstValue($row, [
            'imagen_referencia',
            'imagen',
            'mapa',
        ]),
    ];

    $recordJson = json_encode(
        $record,
        JSON_UNESCAPED_UNICODE
        | JSON_UNESCAPED_SLASHES
        | JSON_INVALID_UTF8_SUBSTITUTE
    );

    $key = hash(
        'sha256',
        (string) $recordJson
    );

    if (isset($seen[$key])) {
        continue;
    }

    $seen[$key] = true;
    $records[] = $record;

    if (count($records) >= MAX_RESULTS) {
        break;
    }
}

fclose($handle);

respond(200, [
    'ok' => true,
    'found' => count($records) > 0,
    'records' => $records,
]);
