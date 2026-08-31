<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

/**
 * ==========================================================
 * RESULTADOS EXAMEN GENERAL JULIO 2026-2
 * Endpoint de consulta de resultados por DNI
 * ==========================================================
 */

const ROOT_PATH = __DIR__ . '/..';

/**
 * Archivo exclusivo para el Examen General Julio 2026-2.
 */
const CSV_PATH = ROOT_PATH . '/data_privada/examen_general_julio_2026_2.csv';

/**
 * Cambiar a "," si el CSV está separado por comas.
 */
const CSV_DELIM = ';';

/**
 * Prefijo único para los códigos de verificación.
 */
const CODE_PREFIX = 'EXAMEN-GENERAL-JULIO-2026-2';

/**
 * Se recomienda configurar APP_SECRET en el servidor.
 */
$APP_SECRET = getenv('APP_SECRET')
    ?: 'CAMBIAR-POR-UNA-CLAVE-SECRETA-LARGA-Y-UNICA';

/**
 * ==========================================================
 * RESPUESTAS JSON
 * ==========================================================
 */

function json_response(
    bool $ok,
    array $payload = [],
    int $http = 200
): void {
    http_response_code($http);

    $response = $ok
        ? [
            'ok'   => true,
            'data' => $payload
        ]
        : array_merge(
            ['ok' => false],
            $payload
        );

    echo json_encode(
        $response,
        JSON_UNESCAPED_UNICODE |
        JSON_UNESCAPED_SLASHES
    );

    exit;
}

function json_error(
    string $message,
    int $http = 400,
    array $extra = []
): void {
    json_response(
        false,
        array_merge(
            ['error' => $message],
            $extra
        ),
        $http
    );
}

/**
 * ==========================================================
 * UTILIDADES
 * ==========================================================
 */

function normalizar_texto(string $text): string
{
    $text = trim($text);
    $text = mb_strtolower($text, 'UTF-8');

    $text = strtr($text, [
        'á' => 'a',
        'é' => 'e',
        'í' => 'i',
        'ó' => 'o',
        'ú' => 'u',
        'ü' => 'u',
        'ñ' => 'n'
    ]);

    return preg_replace('/\s+/', ' ', $text) ?? $text;
}

function normalizar_dni(string $dni): string
{
    return preg_replace('/\D+/', '', trim($dni)) ?? '';
}

function es_ingreso(string $estado): bool
{
    $estado = normalizar_texto($estado);

    return in_array($estado, [
        'ingreso',
        'ingresante',
        'ingresa',
        'ingreso(a)',
        'si ingreso',
        'admitido',
        'admitida',
        'aprobado',
        'aprobada'
    ], true);
}

function parse_puntaje(string $value): float
{
    $value = trim($value);
    $value = str_replace(',', '.', $value);

    return is_numeric($value)
        ? (float) $value
        : 0.0;
}

function abrir_csv(string $path): SplFileObject
{
    if (!is_file($path)) {
        json_error(
            'No se encontró el archivo de resultados del Examen General Julio 2026-2.',
            500
        );
    }

    if (!is_readable($path)) {
        json_error(
            'El archivo de resultados del Examen General Julio 2026-2 no tiene permisos de lectura.',
            500
        );
    }

    $file = new SplFileObject($path, 'r');

    $file->setFlags(
        SplFileObject::READ_CSV |
        SplFileObject::SKIP_EMPTY |
        SplFileObject::DROP_NEW_LINE
    );

    $file->setCsvControl(CSV_DELIM);

    return $file;
}

function crear_mapa_cabecera(array $header): array
{
    $map = [];

    foreach ($header as $index => $column) {
        $key = normalizar_texto((string) $column);

        if ($key !== '') {
            $map[$key] = $index;
        }
    }

    return $map;
}

function obtener_columna(
    array $row,
    array $map,
    array $names,
    ?int $fallback = null
): string {
    foreach ($names as $name) {
        $key = normalizar_texto($name);

        if (array_key_exists($key, $map)) {
            $index = $map[$key];

            return isset($row[$index])
                ? trim((string) $row[$index])
                : '';
        }
    }

    if ($fallback !== null && isset($row[$fallback])) {
        return trim((string) $row[$fallback]);
    }

    return '';
}

function generar_codigo_verificacion(
    string $dni,
    array $record,
    string $secret
): string {
    $base = implode('|', [
        $dni,
        $record['nombre'] ?? '',
        $record['carrera'] ?? '',
        $record['campus'] ?? '',
        $record['modalidad'] ?? '',
        $record['estado'] ?? '',
        $record['puntaje'] ?? '',
        $record['vacante'] ?? '',
        'EXAMEN-GENERAL-JULIO-2026-2'
    ]);

    $hash = strtoupper(
        substr(
            hash_hmac('sha256', $base, $secret),
            0,
            8
        )
    );

    return CODE_PREFIX . '-' . $dni . '-' . $hash;
}

/**
 * ==========================================================
 * VALIDACIÓN DEL REQUEST
 * ==========================================================
 */

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_error(
        'Método no permitido. Use POST.',
        405
    );
}

$dni = normalizar_dni(
    isset($_POST['dni'])
        ? (string) $_POST['dni']
        : ''
);

if (!preg_match('/^\d{8}$/', $dni)) {
    json_error(
        'Ingrese un DNI válido de 8 dígitos.',
        400
    );
}

/**
 * ==========================================================
 * LECTURA DEL CSV
 * ==========================================================
 */

$file = abrir_csv(CSV_PATH);

$header = $file->fgetcsv();

if (!is_array($header) || count($header) < 2) {
    json_error(
        'El archivo CSV del Examen General Julio 2026-2 no contiene una cabecera válida.',
        500
    );
}

$map = crear_mapa_cabecera($header);

$mejorRegistro = null;
$historial = [];

$prioridadMejor = -1;
$mejorPuntaje = null;
$cantidadIngresos = 0;

/**
 * ==========================================================
 * ESTRUCTURA ESPERADA DEL CSV
 * ==========================================================
 *
 * A: DNI
 * B: Nombre completo
 * C: Carrera o programa
 * D: Campus o sede
 * E: Modalidad de ingreso
 * F: Puntaje o nota final
 * G: Vacante, puesto u orden
 * H: Estado o condición
 *
 * Ejemplo:
 *
 * DNI;NOMBRE COMPLETO;CARRERA;CAMPUS;MODALIDAD;PUNTAJE;VACANTE;ESTADO
 * 12345678;JUAN PEREZ;INGENIERIA DE SISTEMAS;JULIACA;EXAMEN GENERAL;15.50;4;INGRESANTE
 */

foreach ($file as $row) {
    if (!is_array($row) || count($row) < 2) {
        continue;
    }

    $dniCsv = normalizar_dni(
        obtener_columna(
            $row,
            $map,
            ['dni', 'documento', 'numero de documento'],
            0
        )
    );

    if ($dniCsv !== $dni) {
        continue;
    }

    $registro = [
        'dni' => $dni,

        'nombre' => obtener_columna(
            $row,
            $map,
            [
                'nombre completo',
                'apellidos y nombres',
                'nombre',
                'nombres'
            ],
            1
        ),

        'carrera' => obtener_columna(
            $row,
            $map,
            [
                'programas',
                'programa',
                'carrera',
                'escuela profesional'
            ],
            2
        ),

        'campus' => obtener_columna(
            $row,
            $map,
            [
                'campus',
                'filial',
                'sede'
            ],
            3
        ),

        'modalidad' => obtener_columna(
            $row,
            $map,
            [
                'modalidad de ingreso',
                'modalidad',
                'tipo de ingreso'
            ],
            4
        ),

        'puntaje' => obtener_columna(
            $row,
            $map,
            [
                'puntaje',
                'nota',
                'nota final',
                'promedio final'
            ],
            5
        ),

        'vacante' => obtener_columna(
            $row,
            $map,
            [
                'vacante',
                'puesto',
                'orden',
                'orden de merito',
                'orden de mérito'
            ],
            6
        ),

        'estado' => obtener_columna(
            $row,
            $map,
            [
                'estado',
                'condicion',
                'condición',
                'resultado'
            ],
            7
        )
    ];

    $historial[] = [
        'carrera'   => $registro['carrera'],
        'campus'    => $registro['campus'],
        'modalidad' => $registro['modalidad'],
        'puntaje'   => $registro['puntaje'],
        'vacante'   => $registro['vacante'],
        'estado'    => $registro['estado']
    ];

    $prioridadActual = es_ingreso($registro['estado'])
        ? 1
        : 0;

    $puntajeActual = parse_puntaje(
        $registro['puntaje']
    );

    if ($prioridadActual === 1) {
        $cantidadIngresos++;
    }

    $esMejorRegistro =
        $prioridadActual > $prioridadMejor ||
        (
            $prioridadActual === $prioridadMejor &&
            (
                $mejorPuntaje === null ||
                $puntajeActual > $mejorPuntaje
            )
        );

    if ($esMejorRegistro) {
        $mejorRegistro = $registro;
        $prioridadMejor = $prioridadActual;
        $mejorPuntaje = $puntajeActual;
    }
}

/**
 * ==========================================================
 * RESULTADO NO ENCONTRADO
 * ==========================================================
 */

if ($mejorRegistro === null) {
    json_error(
        'No se encontró un resultado para el DNI ingresado en el Examen General Julio 2026-2.',
        404
    );
}

/**
 * ==========================================================
 * RESPUESTA FINAL
 * ==========================================================
 */

$mejorRegistro['proceso'] = 'Examen General Julio 2026-2';
$mejorRegistro['periodo'] = '2026-2';
$mejorRegistro['cantidad_ingresos'] = $cantidadIngresos;
$mejorRegistro['historial'] = $historial;

$mejorRegistro['codigo_verificacion'] =
    generar_codigo_verificacion(
        $dni,
        $mejorRegistro,
        $APP_SECRET
    );

json_response(
    true,
    $mejorRegistro
);