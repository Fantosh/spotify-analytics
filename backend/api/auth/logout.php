<?php
// POST /api/auth/logout.php

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';

setCorsHeaders();

$header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if (preg_match('/^Bearer\s+(.+)$/i', $header, $m)) {
    $hash = hash('sha256', $m[1]);
    $db   = getDB();
    $db->prepare('DELETE FROM user_sessions WHERE token_hash = :hash')
       ->execute([':hash' => $hash]);
}

jsonResponse(['message' => 'Logged out']);
