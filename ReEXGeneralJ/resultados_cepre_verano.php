<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

/**
 * =========================
 * CONFIG (CEPRE VERANO)
 * =========================
 */
const ROOT_PATH   = __DIR__ . '/..'; // ✅ ReExamenes/.. => public_html
const CSV_PATH    = ROOT_PATH . '/data_privada/cepre_verano.csv';
const CSV_DELIM   = ';';
const CODE_PREFIX = 'CEPREVER-2026';

$APP_SECRET = getenv('APP_SECRET') ?: 'CAMBIAME-SECRET-LARGO-Y-UNICO';

/**
 * =========================
 * Helpers
 * =========================
 */
function json_error(string $msg, int $http = 400, array $extra = []): void {
  http_response_code($http);
  echo json_encode(array_merge(['ok' => false, 'error' => $msg], $extra), JSON_UNESCAPED_UNICODE);
  exit;
}

function json_ok(array $data, int $http = 200): void {
  http_response_code($http);
  echo json_encode(['ok' => true, 'data' => $data], JSON_UNESCAPED_UNICODE);
  exit;
}

function normalizar_texto(string $txt): string {
  $txt = trim($txt);
  // quitar BOM si existe
  $txt = preg_replace('/^\xEF\xBB\xBF/', '', $txt) ?? $txt;

  $txt = mb_strtolower($txt, 'UTF-8');
  $txt = strtr($txt, [
    'á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n',
    'Á'=>'a','É'=>'e','Í'=>'i','Ó'=>'o','Ú'=>'u','Ü'=>'u','Ñ'=>'n',
  ]);
  $txt = preg_replace('/\s+/', ' ', $txt) ?? $txt;
  return $txt;
}

function es_ingreso(string $estado): bool {
  $e = normalizar_texto($estado);
  $e = str_replace(['.', ',', ';', ':'], '', $e);

  if ($e === '') return false;

  // Evitar que "NO INGRESO" cuente como ingreso
  if (str_contains($e, 'no ingres')) return false;

  if (str_contains($e, 'ingres')) return true;
  if (str_contains($e, 'apto')) return true;
  if (str_contains($e, 'aprob')) return true;
  if (str_contains($e, 'admit')) return true;

  if ($e === 'si' || $e === 'sí') return true;

  return false;
}

function parse_puntaje(string $puntaje): float {
  $p = trim($puntaje);
  $p = str_replace(',', '.', $p);
  return is_numeric($p) ? (float)$p : 0.0;
}

function abrir_csv(string $path, string $delimiter): SplFileObject {
  if (!file_exists($path)) {
    json_error('No se encontró el archivo de resultados.', 500, ['ruta_usada' => $path]);
  }
  if (!is_readable($path)) {
    json_error('El archivo existe pero no tiene permisos de lectura.', 500, ['ruta_usada' => $path]);
  }

  $file = new SplFileObject($path, 'r');
  $file->setFlags(SplFileObject::READ_CSV | SplFileObject::SKIP_EMPTY);
  $file->setCsvControl($delimiter);
  return $file;
}

function header_map(array $headerRow): array {
  $map = [];
  foreach ($headerRow as $i => $col) {
    $key = normalizar_texto((string)$col);
    if ($key !== '') $map[$key] = $i;
  }
  return $map;
}

function col(array $row, array $map, array $names, ?int $fallbackIndex = null): string {
  foreach ($names as $n) {
    $k = normalizar_texto($n);
    if (isset($map[$k])) {
      $idx = $map[$k];
      return isset($row[$idx]) ? trim((string)$row[$idx]) : '';
    }
  }
  if ($fallbackIndex !== null) {
    return isset($row[$fallbackIndex]) ? trim((string)$row[$fallbackIndex]) : '';
  }
  return '';
}

function generar_codigo(string $dni, array $best, string $secret): string {
  $cadena = $dni . '|' .
    ($best['nombre'] ?? '') . '|' .
    ($best['carrera'] ?? '') . '|' .
    ($best['campus'] ?? '') . '|' .
    ($best['modalidad'] ?? '') . '|' .
    ($best['estado'] ?? '') . '|' .
    ($best['puntaje'] ?? '') . '|' .
    ($best['puesto'] ?? '');

  $hash = substr(hash_hmac('sha256', $cadena, $secret), 0, 8);
  return CODE_PREFIX . '-' . $dni . '-' . strtoupper($hash);
}

/**
 * =========================
 * Endpoint
 * =========================
 */
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  json_error('Método no permitido', 405);
}

$dni = isset($_POST['dni']) ? trim((string)$_POST['dni']) : '';
if (!preg_match('/^\d{8}$/', $dni)) {
  json_error('DNI inválido', 400);
}

$file = abrir_csv(CSV_PATH, CSV_DELIM);

$header = $file->fgetcsv();
if (!is_array($header) || count($header) < 2) {
  json_error('El archivo de resultados no tiene una cabecera válida.', 500, ['ruta_usada' => CSV_PATH]);
}

$map = header_map($header);

/**
 * CSV:
 * DNI;Nombre completo;Programas;Campus;Modalidad de ingreso;Puntaje;Vacante;Estado
 */
$encontrado = null;
$historial = [];
$prioridadEncontrado = -1;
$mejorPuntaje = null;
$conteoIngresos = 0;

foreach ($file as $row) {
  if (!is_array($row) || count($row) < 2) continue;

  $dni_csv = col($row, $map, ['dni'], 0);
  if ($dni_csv !== $dni) continue;

  $nombre    = col($row, $map, ['nombre completo'], 1);
  $carrera   = col($row, $map, ['programas'], 2); // ✅ tu front quiere "carrera"
  $campus    = col($row, $map, ['campus'], 3);
  $modalidad = col($row, $map, ['modalidad de ingreso'], 4);
  $puntaje   = col($row, $map, ['puntaje'], 5);
  $puesto    = col($row, $map, ['vacante'], 6);   // ✅ tu front quiere "puesto"
  $estado    = col($row, $map, ['estado'], 7);

  $historial[] = [
    'carrera'   => $carrera,
    'campus'    => $campus,
    'modalidad' => $modalidad,
    'puntaje'   => $puntaje,
    'puesto'    => $puesto,
    'estado'    => $estado,
  ];

  $prioridadActual = es_ingreso($estado) ? 1 : 0;
  if ($prioridadActual === 1) $conteoIngresos++;

  $puntajeNum = parse_puntaje($puntaje);

  $esMejor = false;
  if ($prioridadActual > $prioridadEncontrado) {
    $esMejor = true;
  } elseif ($prioridadActual === $prioridadEncontrado) {
    if ($mejorPuntaje === null || $puntajeNum > $mejorPuntaje) $esMejor = true;
  }

  if ($esMejor) {
    $encontrado = [
      'dni'       => $dni,
      'nombre'    => $nombre,
      'carrera'   => $carrera,
      'campus'    => $campus,
      'modalidad' => $modalidad,
      'puntaje'   => $puntaje,
      'puesto'    => $puesto,
      'estado'    => $estado,
    ];
    $prioridadEncontrado = $prioridadActual;
    $mejorPuntaje = $puntajeNum;
  }
}

if (!$encontrado) {
  json_error('No se encontró registro para el DNI ingresado.', 404, [
    'ruta_csv' => CSV_PATH,
    'delimiter' => CSV_DELIM
  ]);
}

$encontrado['cantidad_ingresos'] = $conteoIngresos;
$encontrado['historial'] = $historial;
$encontrado['codigo_verificacion'] = generar_codigo($dni, $encontrado, $APP_SECRET);

json_ok($encontrado);