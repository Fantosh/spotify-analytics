<?php
// POST /api/auth/register.php
// Body: { "email": "...", "password": "...", "display_name": "..." }

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonError('Method not allowed', 405);
}

$body        = getRequestBody();
$email       = trim($body['email'] ?? '');
$password    = $body['password'] ?? '';
$displayName = trim($body['display_name'] ?? '');

if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonError('Valid email required');
}
if (strlen($password) < 8) {
    jsonError('Password must be at least 8 characters');
}

$db = getDB();

// Check duplicate
$chk = $db->prepare('SELECT id FROM users WHERE email = :email');
$chk->execute([':email' => $email]);
if ($chk->fetch()) {
    jsonError('Email already registered', 409);
}

$hash = password_hash($password, PASSWORD_BCRYPT);
$stmt = $db->prepare('
    INSERT INTO users (email, password_hash, display_name)
    VALUES (:email, :hash, :name)
    RETURNING id, role
');
$stmt->execute([':email' => $email, ':hash' => $hash, ':name' => $displayName ?: $email]);
$user = $stmt->fetch();

$token = generateSessionToken($user['id']);
jsonResponse(['token' => $token, 'role' => $user['role'], 'display_name' => $displayName ?: $email], 201);
