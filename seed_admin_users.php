<?php
declare(strict_types=1);

require_once __DIR__ . '/app/bootstrap.php';

echo '<pre>';

try {
    $pdo = DB::conn();

    $users = [
        ['Administrador General', 'admin', 'R@ul0924', 'admin'],
        ['Editor Entrevistas', 'editor', 'Editor123*', 'editor'],
        ['Psicólogo Principal', 'psicologo1', 'Psico123*', 'psicologo'],
        ['Supervisor', 'visor', 'Visor123*', 'visor'],
    ];

    $stmtCheck = $pdo->prepare("SELECT id FROM admin_users WHERE usuario = ? LIMIT 1");
    $stmtInsert = $pdo->prepare("
        INSERT INTO admin_users (nombre, usuario, password_hash, rol, activo)
        VALUES (?, ?, ?, ?, 1)
    ");

    foreach ($users as [$nombre, $usuario, $clave, $rol]) {
        $stmtCheck->execute([$usuario]);
        $exists = $stmtCheck->fetch();

        if ($exists) {
            echo "Ya existe: {$usuario}\n";
            continue;
        }

        $stmtInsert->execute([
            $nombre,
            $usuario,
            password_hash($clave, PASSWORD_DEFAULT),
            $rol
        ]);

        echo "Creado: {$usuario}\n";
    }

    echo "Proceso terminado.\n";
} catch (Throwable $e) {
    echo "Error: " . $e->getMessage();
}

echo '</pre>';