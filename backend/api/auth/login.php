<?php
// POST /api/auth/login.php
// Body: { "email": "...", "password": "..." }

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonError('Method not allowed', 405);
}

$body     = getRequestBody();
$email    = trim($body['email'] ?? '');
$password = $body['password'] ?? '';

if (!$email || !$password) {
    jsonError('Email and password required');
}

$db   = getDB();
$stmt = $db->prepare('SELECT * FROM users WHERE email = :email LIMIT 1');
$stmt->execute([':email' => $email]);
$user = $stmt->fetch();

if (!$user || !$user['password_hash'] || !password_verify($password, $user['password_hash'])) {
    jsonError('Invalid credentials', 401);
}

$token = generateSessionToken($user['id']);

jsonResponse([
    'token'        => $token,
    'role'         => $user['role'],
    'display_name' => $user['display_name'],
    'avatar_url'   => $user['avatar_url'],
]);
