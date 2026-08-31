<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

/**
 * ==========================================================
 * RESULTADOS CEPRE OTOÑO 2026
 * Endpoint de consulta por DNI
 * ==========================================================
 */

const ROOT_PATH   = __DIR__ . '/..';
const CSV_PATH    = ROOT_PATH . '/data_privada/cepre_otoño.csv';
const CSV_DELIM   = ';';
const CODE_PREFIX = 'CEPRE-OTONO-2026';

$APP_SECRET = getenv('APP_SECRET') ?: 'CAMBIAME-SECRET-LARGO-Y-UNICO';

/**
 * ==========================================================
 * RESPUESTAS JSON
 * ==========================================================
 */
function json_response(bool $ok, array $payload = [], int $http = 200): void {
  http_response_code($http);
  echo json_encode(
    $ok ? ['ok' => true, 'data' => $payload] : array_merge(['ok' => false], $payload),
    JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
  );
  exit;
}

function json_error(string $message, int $http = 400, array $extra = []): void {
  json_response(false, array_merge(['error' => $message], $extra), $http);
}

/**
 * ==========================================================
 * UTILIDADES
 * ==========================================================
 */
function normalizar_texto(string $text): string {
  $text = trim($text);
  $text = mb_strtolower($text, 'UTF-8');

  $text = strtr($text, [
    'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u',
    'ü' => 'u', 'ñ' => 'n',
    'Á' => 'a', 'É' => 'e', 'Í' => 'i', 'Ó' => 'o', 'Ú' => 'u',
    'Ü' => 'u', 'Ñ' => 'n',
  ]);

  return preg_replace('/\s+/', ' ', $text) ?? $text;
}

function normalizar_dni(string $dni): string {
  return preg_replace('/\D+/', '', trim($dni)) ?? '';
}

function es_ingreso(string $estado): bool {
  $estado = normalizar_texto($estado);

  return in_array($estado, [
    'ingreso',
    'ingresó',
    'ingresante',
    'ingresa',
    'ingreso(a)',
    'si ingreso',
    'sí ingreso',
    'admitido',
    'admitida',
    'aprobado',
    'aprobada'
  ], true);
}

function parse_puntaje(string $value): float {
  $value = str_replace(',', '.', trim($value));
  return is_numeric($value) ? (float) $value : 0.0;
}

function abrir_csv(string $path): SplFileObject {
  if (!is_file($path)) {
    json_error('No se encontró el archivo de resultados CEPRE Otoño.', 500);
  }

  if (!is_readable($path)) {
    json_error('El archivo de resultados no tiene permisos de lectura.', 500);
  }

  $file = new SplFileObject($path, 'r');
  $file->setFlags(SplFileObject::READ_CSV | SplFileObject::SKIP_EMPTY);
  $file->setCsvControl(CSV_DELIM);

  return $file;
}

function crear_mapa_cabecera(array $header): array {
  $map = [];

  foreach ($header as $index => $column) {
    $key = normalizar_texto((string) $column);
    if ($key !== '') {
      $map[$key] = $index;
    }
  }

  return $map;
}

function obtener_columna(array $row, array $map, array $names, ?int $fallback = null): string {
  foreach ($names as $name) {
    $key = normalizar_texto($name);

    if (array_key_exists($key, $map)) {
      $index = $map[$key];
      return isset($row[$index]) ? trim((string) $row[$index]) : '';
    }
  }

  return $fallback !== null && isset($row[$fallback])
    ? trim((string) $row[$fallback])
    : '';
}

function generar_codigo_verificacion(string $dni, array $record, string $secret): string {
  $base = implode('|', [
    $dni,
    $record['nombre'] ?? '',
    $record['carrera'] ?? '',
    $record['campus'] ?? '',
    $record['modalidad'] ?? '',
    $record['estado'] ?? '',
    $record['puntaje'] ?? '',
    $record['vacante'] ?? '',
  ]);

  $hash = strtoupper(substr(hash_hmac('sha256', $base, $secret), 0, 8));

  return CODE_PREFIX . '-' . $dni . '-' . $hash;
}

/**
 * ==========================================================
 * VALIDACIÓN DEL REQUEST
 * ==========================================================
 */
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  json_error('Método no permitido. Use POST.', 405);
}

$dni = normalizar_dni($_POST['dni'] ?? '');

if (!preg_match('/^\d{8}$/', $dni)) {
  json_error('Ingrese un DNI válido de 8 dígitos.', 400);
}

/**
 * ==========================================================
 * LECTURA DEL CSV
 * ==========================================================
 */
$file = abrir_csv(CSV_PATH);

$header = $file->fgetcsv();

if (!is_array($header) || count($header) < 2) {
  json_error('El archivo CSV no contiene una cabecera válida.', 500);
}

$map = crear_mapa_cabecera($header);

$mejorRegistro = null;
$historial = [];
$prioridadMejor = -1;
$mejorPuntaje = null;
$cantidadIngresos = 0;

/**
 * CSV esperado:
 * A: DNI
 * B: Nombre completo
 * C: Carrera / Programa
 * D: Campus / Sede
 * E: Modalidad
 * F: Puntaje / Nota
 * G: Vacante / Puesto
 * H: Estado / Condición
 */
foreach ($file as $row) {
  if (!is_array($row) || count($row) < 2) {
    continue;
  }

  $dniCsv = normalizar_dni(obtener_columna($row, $map, ['dni'], 0));

  if ($dniCsv !== $dni) {
    continue;
  }

  $registro = [
    'dni'       => $dni,
    'nombre'    => obtener_columna($row, $map, ['nombre completo', 'nombre', 'nombres'], 1),
    'carrera'   => obtener_columna($row, $map, ['programas', 'programa', 'carrera'], 2),
    'campus'    => obtener_columna($row, $map, ['campus', 'filial', 'sede'], 3),
    'modalidad' => obtener_columna($row, $map, ['modalidad de ingreso', 'modalidad'], 4),
    'puntaje'   => obtener_columna($row, $map, ['puntaje', 'nota', 'nota final'], 5),
    'vacante'   => obtener_columna($row, $map, ['vacante', 'puesto', 'orden'], 6),
    'estado'    => obtener_columna($row, $map, ['estado', 'condicion', 'condición'], 7),
  ];

  $historial[] = [
    'carrera'   => $registro['carrera'],
    'campus'    => $registro['campus'],
    'modalidad' => $registro['modalidad'],
    'puntaje'   => $registro['puntaje'],
    'vacante'   => $registro['vacante'],
    'estado'    => $registro['estado'],
  ];

  $prioridadActual = es_ingreso($registro['estado']) ? 1 : 0;
  $puntajeActual = parse_puntaje($registro['puntaje']);

  if ($prioridadActual === 1) {
    $cantidadIngresos++;
  }

  $esMejorRegistro =
    $prioridadActual > $prioridadMejor ||
    (
      $prioridadActual === $prioridadMejor &&
      ($mejorPuntaje === null || $puntajeActual > $mejorPuntaje)
    );

  if ($esMejorRegistro) {
    $mejorRegistro = $registro;
    $prioridadMejor = $prioridadActual;
    $mejorPuntaje = $puntajeActual;
  }
}

if ($mejorRegistro === null) {
  json_error('No se encontró registro para el DNI ingresado en CEPRE Otoño.', 404);
}

$mejorRegistro['cantidad_ingresos'] = $cantidadIngresos;
$mejorRegistro['historial'] = $historial;
$mejorRegistro['codigo_verificacion'] = generar_codigo_verificacion($dni, $mejorRegistro, $APP_SECRET);

json_response(true, $mejorRegistro);