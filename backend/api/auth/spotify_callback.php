<?php
// GET /api/auth/spotify_callback.php
// Handles Spotify's redirect after user authorises

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';
require_once __DIR__ . '/../../services/SpotifyService.php';

// Don't set JSON content-type here — we might redirect
header('Access-Control-Allow-Credentials: true');

// ── CSRF / state check ────────────────────────────────────
$state       = $_GET['state']  ?? '';
$cookieState = $_COOKIE['spotify_oauth_state'] ?? '';
if (!$state || $state !== $cookieState) {
    header('Location: ' . FRONTEND_URL . '/callback?error=state_mismatch');
    exit;
}
setcookie('spotify_oauth_state', '', time() - 1, '/');

// ── Error from Spotify ────────────────────────────────────
if (isset($_GET['error'])) {
    header('Location: ' . FRONTEND_URL . '/callback?error=' . urlencode($_GET['error']));
    exit;
}

$code = $_GET['code'] ?? '';
if (!$code) {
    header('Location: ' . FRONTEND_URL . '/callback?error=no_code');
    exit;
}

// ── Exchange code for tokens ──────────────────────────────
$tokens = SpotifyService::getAccessToken($code);

// Surface the real error from Spotify / network to the frontend
if (empty($tokens['access_token'])) {
    $reason = $tokens['error'] ?? $tokens['_error'] ?? $tokens['_msg'] ?? 'unknown';
    $detail = $tokens['error_description'] ?? '';

    // Log for the PHP server terminal
    error_log('[callback] Token exchange failed. Reason: ' . $reason . ' | ' . $detail);
    error_log('[callback] Full response: ' . json_encode($tokens));

    $msg = urlencode("token_exchange_failed: $reason" . ($detail ? " — $detail" : ''));
    header('Location: ' . FRONTEND_URL . '/callback?error=' . $msg);
    exit;
}

$accessToken  = $tokens['access_token'];
$refreshToken = $tokens['refresh_token'] ?? '';
$expiresIn    = (int)($tokens['expires_in'] ?? 3600);
$expiresAt    = (new DateTimeImmutable())->modify("+{$expiresIn} seconds")->format('Y-m-d H:i:s');

// ── Get Spotify profile ───────────────────────────────────
$profile = SpotifyService::getMe($accessToken);
if (empty($profile['id'])) {
    $reason = $profile['_error'] ?? 'unknown';
    error_log('[callback] Profile fetch failed: ' . json_encode($profile));
    header('Location: ' . FRONTEND_URL . '/callback?error=' . urlencode("profile_fetch_failed: $reason"));
    exit;
}

$spotifyId   = $profile['id'];
$displayName = $profile['display_name'] ?? $profile['id'];
$email       = $profile['email'] ?? null;
$avatarUrl   = $profile['images'][0]['url'] ?? '';

// ── Upsert user ───────────────────────────────────────────
$db   = getDB();
$stmt = $db->prepare('
    INSERT INTO users (spotify_id, email, display_name, avatar_url, access_token, refresh_token, token_expires_at)
    VALUES (:sid, :email, :name, :img, :at, :rt, :exp)
    ON CONFLICT (spotify_id) DO UPDATE SET
        email            = COALESCE(EXCLUDED.email, users.email),
        display_name     = EXCLUDED.display_name,
        avatar_url       = EXCLUDED.avatar_url,
        access_token     = EXCLUDED.access_token,
        refresh_token    = COALESCE(EXCLUDED.refresh_token, users.refresh_token),
        token_expires_at = EXCLUDED.token_expires_at,
        updated_at       = NOW()
    RETURNING id, role
');
$stmt->execute([
    ':sid'   => $spotifyId,
    ':email' => $email,
    ':name'  => $displayName,
    ':img'   => $avatarUrl,
    ':at'    => $accessToken,
    ':rt'    => $refreshToken,
    ':exp'   => $expiresAt,
]);
$user = $stmt->fetch();

// ── Create session ────────────────────────────────────────
$sessionToken = generateSessionToken($user['id']);

// ── Redirect to frontend ──────────────────────────────────
$params = http_build_query([
    'token'        => $sessionToken,
    'role'         => $user['role'] ?? '',
    'display_name' => $displayName,
    'avatar_url'   => $avatarUrl,
]);
header('Location: ' . FRONTEND_URL . '/callback?' . $params);
exit;
