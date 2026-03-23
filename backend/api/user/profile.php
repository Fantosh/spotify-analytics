<?php
// GET/PUT /api/user/profile.php

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';

setCorsHeaders();
$user = requireAuth();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    jsonResponse([
        'id'           => $user['id'],
        'email'        => $user['email'],
        'display_name' => $user['display_name'],
        'avatar_url'   => $user['avatar_url'],
        'role'         => $user['role'],
        'spotify_id'   => $user['spotify_id'],
        'created_at'   => $user['created_at'],
    ]);
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $body        = getRequestBody();
    $displayName = trim($body['display_name'] ?? $user['display_name']);
    $avatarUrl   = trim($body['avatar_url']   ?? $user['avatar_url']);

    $db = getDB();
    $db->prepare('UPDATE users SET display_name=:n, avatar_url=:a, updated_at=NOW() WHERE id=:id')
       ->execute([':n' => $displayName, ':a' => $avatarUrl, ':id' => $user['id']]);

    jsonResponse(['display_name' => $displayName, 'avatar_url' => $avatarUrl]);
}

jsonError('Method not allowed', 405);
