<?php
// ============================================================
//  Auth Middleware
// ============================================================

require_once __DIR__ . '/../config/database.php';

/**
 * Verify the Bearer token and return the user row.
 * Exits with 401 if token is invalid/expired.
 */
function requireAuth(): array {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (!preg_match('/^Bearer\s+(.+)$/i', $header, $m)) {
        jsonError('Unauthorised – no token', 401);
    }
    $raw  = $m[1];
    $hash = hash('sha256', $raw);

    $db   = getDB();
    $stmt = $db->prepare('
        SELECT u.* FROM user_sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = :hash AND s.expires_at > NOW()
        LIMIT 1
    ');
    $stmt->execute([':hash' => $hash]);
    $user = $stmt->fetch();

    if (!$user) jsonError('Unauthorised – invalid or expired token', 401);
    return $user;
}

/**
 * Generate a new session token and persist it.
 */
function generateSessionToken(string $userId): string {
    $token    = bin2hex(random_bytes(32));
    $hash     = hash('sha256', $token);
    $expiry   = (new DateTimeImmutable())->modify('+30 days')->format('Y-m-d H:i:s');

    $db = getDB();
    $db->prepare('
        INSERT INTO user_sessions (user_id, token_hash, expires_at)
        VALUES (:uid, :hash, :exp)
    ')->execute([':uid' => $userId, ':hash' => $hash, ':exp' => $expiry]);

    return $token;
}
