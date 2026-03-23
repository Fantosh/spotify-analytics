<?php
// POST /api/user/role.php

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';

setCorsHeaders();
$user = requireAuth();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonError('Method not allowed', 405);

$body = getRequestBody();
$role = $body['role'] ?? '';

if (!in_array($role, ['listener', 'creator'], true)) {
    jsonError('Role must be listener or creator');
}

$db = getDB();
$db->prepare('UPDATE users SET role=:role, updated_at=NOW() WHERE id=:id')
   ->execute([':role' => $role, ':id' => $user['id']]);

jsonResponse(['role' => $role]);
