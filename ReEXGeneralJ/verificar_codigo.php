<?php
// ---- LÓGICA PHP AL INICIO ----
error_reporting(E_ALL);
ini_set('display_errors', 1);

$resultado = null;
$mensaje   = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $dni    = isset($_POST['dni']) ? trim($_POST['dni']) : '';
    $codigo = isset($_POST['codigo']) ? trim($_POST['codigo']) : '';

    if (!preg_match('/^\d{8}$/', $dni)) {
        $mensaje = 'DNI inválido. Debe tener 8 dígitos.';
    } else {

        // ✔ MISMA RUTA QUE EN resultados_pref1.php
        $archivo = __DIR__ . '/../data_privada/resultados_pref1.csv';

        if (!file_exists($archivo)) {
            $mensaje = 'No se encontró el archivo de resultados. Ruta usada: ' . $archivo;
        } elseif (($f = fopen($archivo, 'r')) === false) {
            $mensaje = 'No se pudo abrir el archivo de resultados.';
        } else {

            $primeraFila = true;
            $encontrado  = null;

            while (($datos = fgetcsv($f, 1000, ';')) !== false) {
                if ($primeraFila) {
                    $primeraFila = false; // saltar cabecera
                    continue;
                }

                $dni_csv   = trim($datos[0] ?? '');
                $nombre    = trim($datos[1] ?? '');
                $carrera   = trim($datos[2] ?? '');
                $modalidad = trim($datos[3] ?? '');
                $puntaje   = trim($datos[4] ?? '');
                $estado    = trim($datos[5] ?? '');

                if ($dni_csv === $dni) {
                    $encontrado = [
                        'dni'       => $dni_csv,
                        'nombre'    => $nombre,
                        'carrera'   => $carrera,
                        'modalidad' => $modalidad,
                        'puntaje'   => $puntaje,
                        'estado'    => $estado,
                    ];
                    break;
                }
            }

            fclose($f);

            if (!$encontrado) {
                $mensaje = 'No se encontró ningún registro para ese DNI en el CSV.';
            } else {

                // ✔ Fórmula HASH igual que en resultados_pref1.php
                $cadena_original = $dni . "|" .
                                   $encontrado['nombre'] . "|" .
                                   $encontrado['carrera'] . "|" .
                                   $encontrado['modalidad'] . "|" .
                                   $encontrado['estado'] . "|" .
                                   $encontrado['puntaje'];

                $hash            = substr(hash('sha256', $cadena_original), 0, 8);
                $codigo_esperado = "PREF1-2025-" . $dni . "-" . $hash;

                // ✔ Si no ingresó código → modo "solo consulta"
                if ($codigo === '') {
                    $valido = null;
                } else {
                    $valido = hash_equals($codigo_esperado, $codigo);
                }

                $resultado = [
                    'valido'          => $valido,
                    'codigo_esperado' => $codigo_esperado,
                    'datos'           => $encontrado,
                ];
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Validador de Código – Preferencial I</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <link
      href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css"
      rel="stylesheet"
    >
</head>
<body class="bg-light">
<div class="container py-5">
    <div class="row justify-content-center">
        <div class="col-md-7">
            <div class="card shadow-sm">
                <div class="card-body">
                    <h4 class="card-title mb-3 text-center">
                        Validador de código de verificación<br>
                        <small class="text-muted">Examen Preferencial I</small>
                    </h4>

                    <p class="small text-muted">
                        Ingrese un DNI y, opcionalmente, un código de verificación.
                        Si deja el código vacío, el sistema mostrará el <strong>código oficial generado</strong>.
                    </p>

                    <form method="post" class="mb-3">
                        <div class="mb-3">
                            <label for="dni" class="form-label">DNI del postulante</label>
                            <input
                              type="text"
                              id="dni"
                              name="dni"
                              class="form-control"
                              maxlength="8"
                              required
                              value="<?php echo isset($dni) ? htmlspecialchars($dni) : ''; ?>"
                            >
                        </div>

                        <div class="mb-3">
                            <label for="codigo" class="form-label">
                                Código de verificación (opcional)
                            </label>
                            <input
                              type="text"
                              id="codigo"
                              name="codigo"
                              class="form-control"
                              placeholder="PREF1-2025-12345678-ABCDEFGH"
                              value="<?php echo isset($codigo) ? htmlspecialchars($codigo) : ''; ?>"
                            >
                        </div>

                        <button type="submit" class="btn btn-primary w-100">
                            Validar / Consultar
                        </button>
                    </form>

                    <?php if ($mensaje): ?>
                        <div class="alert alert-danger">
                            <?php echo htmlspecialchars($mensaje); ?>
                        </div>
                    <?php endif; ?>

                    <?php if ($resultado): ?>
                        <?php if ($resultado['valido'] === true): ?>
                            <!-- Código válido -->
                            <div class="alert alert-success">
                                <h5 class="alert-heading">✅ Código VÁLIDO</h5>
                                <hr>
                                <p><strong>DNI:</strong> <?php echo $resultado['datos']['dni']; ?></p>
                                <p><strong>Nombre:</strong> <?php echo $resultado['datos']['nombre']; ?></p>
                                <p><strong>Carrera:</strong> <?php echo $resultado['datos']['carrera']; ?></p>
                                <p><strong>Modalidad:</strong> <?php echo $resultado['datos']['modalidad']; ?></p>
                                <p><strong>Puntaje:</strong> <?php echo $resultado['datos']['puntaje']; ?></p>
                                <p><strong>Estado:</strong> <?php echo $resultado['datos']['estado']; ?></p>
                                <p class="mt-2"><strong>Código esperado:</strong> <?php echo $resultado['codigo_esperado']; ?></p>
                            </div>

                        <?php elseif ($resultado['valido'] === false): ?>
                            <!-- Código NO válido -->
                            <div class="alert alert-danger">
                                <h5 class="alert-heading">❌ Código NO válido</h5>
                                <hr>
                                <p><strong>Código esperado:</strong> <?php echo $resultado['codigo_esperado']; ?></p>
                                <p><strong>Código ingresado:</strong> <?php echo htmlspecialchars($codigo); ?></p>
                                <hr>
                                <p><strong>DNI:</strong> <?php echo $resultado['datos']['dni']; ?></p>
                                <p><strong>Nombre:</strong> <?php echo $resultado['datos']['nombre']; ?></p>
                                <p><strong>Carrera:</strong> <?php echo $resultado['datos']['carrera']; ?></p>
                                <p><strong>Modalidad:</strong> <?php echo $resultado['datos']['modalidad']; ?></p>
                                <p><strong>Puntaje:</strong> <?php echo $resultado['datos']['puntaje']; ?></p>
                                <p><strong>Estado:</strong> <?php echo $resultado['datos']['estado']; ?></p>
                            </div>

                        <?php else: ?>
                            <!-- Solo consulta del código oficial -->
                            <div class="alert alert-info">
                                <h5 class="alert-heading">ℹ Código oficial del sistema</h5>
                                <p>Este es el código de verificación generado internamente.</p>
                                <hr>
                                <p><strong>DNI:</strong> <?php echo $resultado['datos']['dni']; ?></p>
                                <p><strong>Nombre:</strong> <?php echo $resultado['datos']['nombre']; ?></p>
                                <p><strong>Carrera:</strong> <?php echo $resultado['datos']['carrera']; ?></p>
                                <p><strong>Modalidad:</strong> <?php echo $resultado['datos']['modalidad']; ?></p>
                                <p><strong>Puntaje:</strong> <?php echo $resultado['datos']['puntaje']; ?></p>
                                <p><strong>Estado:</strong> <?php echo $resultado['datos']['estado']; ?></p>

                                <p class="mt-2"><strong>Código generado:</strong>  
                                    <?php echo $resultado['codigo_esperado']; ?>
                                </p>
                            </div>
                        <?php endif; ?>
                    <?php endif; ?>

                    <p class="mt-3 mb-0 text-muted small">
                        Uso interno del área de Admisión. Información validada contra el archivo oficial de resultados.
                    </p>
                </div>
            </div>
        </div>
    </div>
</div>
</body>
</html>
