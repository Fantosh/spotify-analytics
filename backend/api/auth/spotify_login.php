<?php
// GET /api/auth/spotify_login.php
// Redirects the user to Spotify's authorisation page

require_once __DIR__ . '/../../config/spotify.php';
require_once __DIR__ . '/../../config/app.php';

setCorsHeaders();

$state = bin2hex(random_bytes(16));
setcookie('spotify_oauth_state', $state, [
    'expires'  => time() + 600,
    'path'     => '/',
    'httponly' => true,
    'samesite' => 'Lax',
]);

$params = http_build_query([
    'response_type' => 'code',
    'client_id'     => SPOTIFY_CLIENT_ID,
    'scope'         => SPOTIFY_SCOPES,
    'redirect_uri'  => SPOTIFY_REDIRECT_URI,
    'state'         => $state,
    'show_dialog'   => 'false',
]);

header('Location: ' . SPOTIFY_AUTH_URL . '?' . $params);
exit;
