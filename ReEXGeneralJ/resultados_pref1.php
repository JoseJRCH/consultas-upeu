<?php
header('Content-Type: application/json; charset=utf-8');

/* 1. Aceptar solo POST desde el formulario */
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['error' => 'Método no permitido']);
    exit;
}

/* 2. Leer y validar DNI */
$dni = isset($_POST['dni']) ? trim($_POST['dni']) : '';

if (!preg_match('/^\d{8}$/', $dni)) {
    echo json_encode(['error' => 'DNI inválido']);
    exit;
}

/* 3. Ruta del CSV */
$archivo = __DIR__ . '/../data_privada/resultados_pref1.csv';

/**
 * Normalizar texto de estado:
 * - a minúsculas
 * - sin tildes
 * Ejemplos:
 *   "Ingresó"    -> "ingreso"
 *   "No ingresó" -> "no ingreso"
 */
function normalizar_estado($txt) {
    $txt = trim((string)$txt);
    $txt = mb_strtolower($txt, 'UTF-8');
    // quitar acentos manualmente
    $txt = strtr($txt, [
        'á' => 'a', 'é' => 'e', 'í' => 'i',
        'ó' => 'o', 'ú' => 'u',
        'Á' => 'a', 'É' => 'e', 'Í' => 'i',
        'Ó' => 'o', 'Ú' => 'u',
    ]);
    return $txt;
}

if (!file_exists($archivo)) {
    echo json_encode([
        'error'      => 'No se encontró el archivo de resultados.',
        'ruta_usada' => $archivo
    ]);
    exit;
}

if (($f = fopen($archivo, 'r')) === false) {
    echo json_encode(['error' => 'No se pudo abrir el archivo de resultados.']);
    exit;
}

/*
    Lógica de selección de la “mejor” fila por DNI:

    - prioridadEncontrado:
        -1  => nada aún
         0  => estados que NO son ingreso
         1  => estados que son ingreso ("ingreso", "ingresante")

    - Si encontramos varias filas con la misma prioridad,
      nos quedamos con la de mayor puntaje numérico.

    Además, guardamos TODAS las filas de ese DNI en $historial
    para mostrarle al postulante (si procede).
*/

$primeraFila          = true;
$encontrado           = null;
$prioridadEncontrado  = -1;      // -1 nada, 0 no ingreso, 1 ingreso
$mejorPuntajeNumerico = null;    // para desempate
$conteoIngresos       = 0;       // cuántas filas con condición de ingreso hay
$historial            = [];      // todas las filas de ese DNI

while (($datos = fgetcsv($f, 1000, ';')) !== false) {
    if ($primeraFila) {
        $primeraFila = false; // saltar cabecera
        continue;
    }

    // Ajusta índices según estructura del CSV
    $dni_csv   = isset($datos[0]) ? trim($datos[0]) : '';
    $nombre    = isset($datos[1]) ? trim($datos[1]) : '';
    $carrera   = isset($datos[2]) ? trim($datos[2]) : '';
    $modalidad = isset($datos[3]) ? trim($datos[3]) : '';
    $puntaje   = isset($datos[4]) ? trim($datos[4]) : '';
    $estado    = isset($datos[5]) ? trim($datos[5]) : '';

    if ($dni_csv !== $dni) {
        continue;
    }

    // Guardamos esta fila en el historial (para mostrar luego si hace falta)
    $historial[] = [
        'carrera'   => $carrera,
        'modalidad' => $modalidad,
        'puntaje'   => $puntaje,
        'estado'    => $estado,
    ];

    // Normalizamos estado
    $estadoNorm = normalizar_estado($estado); // "ingreso", "no ingreso", etc.

    // Definir prioridad: 1 si es ingreso, 0 si no
    $prioridadActual = (
        $estadoNorm === 'ingreso' ||
        $estadoNorm === 'ingresante'
    ) ? 1 : 0;

    // Contar cuántas filas con ingreso hay (por si necesitas a futuro)
    if ($prioridadActual === 1) {
        $conteoIngresos++;
    }

    // Puntaje numérico para desempate (maneja coma como separador decimal)
    $puntajeNum = floatval(str_replace(',', '.', $puntaje));

    // ¿Esta fila es mejor que la que ya teníamos?
    $esMejorFila = false;

    if ($prioridadActual > $prioridadEncontrado) {
        // Ej.: antes teníamos "no ingreso" (0) y ahora vemos un "ingreso" (1)
        $esMejorFila = true;
    } elseif ($prioridadActual === $prioridadEncontrado) {
        // misma prioridad → usamos el mayor puntaje
        if ($mejorPuntajeNumerico === null || $puntajeNum > $mejorPuntajeNumerico) {
            $esMejorFila = true;
        }
    }

    if ($esMejorFila) {
        $encontrado = [
            'nombre'    => $nombre,
            'carrera'   => $carrera,
            'modalidad' => $modalidad,
            'puntaje'   => $puntaje,
            'estado'    => $estado,
        ];
        $prioridadEncontrado  = $prioridadActual;
        $mejorPuntajeNumerico = $puntajeNum;
    }
}

fclose($f);

if (!$encontrado) {
    echo json_encode(['error' => 'No se encontró registro para el DNI ingresado.']);
    exit;
}

/* 4. Agregar información de cantidad de ingresos y el historial */
$encontrado['cantidad_ingresos'] = $conteoIngresos;
$encontrado['historial']         = $historial;

/* 5. Generar código de verificación seguro
      Debe ser la MISMA fórmula que uses en verificar_codigo.php
*/
$cadena_original = $dni . '|' .
                   $encontrado['nombre'] . '|' .
                   $encontrado['carrera'] . '|' .
                   $encontrado['modalidad'] . '|' .
                   $encontrado['estado'] . '|' .
                   $encontrado['puntaje'];

$hash = substr(hash('sha256', $cadena_original), 0, 8); // 8 caracteres

$encontrado['codigo_verificacion'] = "PREF1-2025-" . $dni . "-" . $hash;

/* 6. Respuesta final */
echo json_encode($encontrado);
