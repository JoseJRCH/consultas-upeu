<?php
declare(strict_types=1);

require_once __DIR__ . '/../../app/bootstrap.php';
require_once __DIR__ . '/../../app/auth.php';
require_once __DIR__ . '/../../app/notification_service.php';

require_role(['admin','editor']);

$result = NotificationService::dispatchPending();
json_response(true, 'Despacho ejecutado.', $result);