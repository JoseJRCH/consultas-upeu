<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';

require_role(['admin','editor','psicologo','visor']);

$pdo = DB::conn();

$carreras = $pdo->query("
    SELECT DISTINCT carrera
    FROM postulantes
    WHERE estado_registro='ACTIVO' AND carrera IS NOT NULL AND carrera <> ''
    ORDER BY carrera ASC
")->fetchAll(PDO::FETCH_COLUMN);

$sedes = $pdo->query("
    SELECT DISTINCT sede
    FROM postulantes
    WHERE estado_registro='ACTIVO' AND sede IS NOT NULL AND sede <> ''
    ORDER BY sede ASC
")->fetchAll(PDO::FETCH_COLUMN);

$psicologos = $pdo->query("
    SELECT nombre FROM (
      SELECT DISTINCT psicologo1 AS nombre
      FROM postulantes
      WHERE estado_registro='ACTIVO' AND psicologo1 IS NOT NULL AND psicologo1 <> ''
      UNION
      SELECT DISTINCT psicologo2 AS nombre
      FROM postulantes
      WHERE estado_registro='ACTIVO' AND psicologo2 IS NOT NULL AND psicologo2 <> ''
    ) t
    ORDER BY nombre ASC
")->fetchAll(PDO::FETCH_COLUMN);

json_response(true, 'Filtros cargados.', [
    'carreras' => $carreras,
    'sedes' => $sedes,
    'psicologos' => $psicologos
]);