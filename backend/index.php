<?php
// ============================================================
//  Entry-point router for the Spotify Analytics Backend
//  PHP built-in server: php -S 0.0.0.0:8000 index.php
//  Apache/Nginx: point DocumentRoot here, mod_rewrite handles routing
// ============================================================

require_once __DIR__ . '/config/app.php';
setCorsHeaders();

$uri    = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uri    = '/' . trim($uri, '/');   // normalise: no trailing slash
$method = $_SERVER['REQUEST_METHOD'];

// Strip /api prefix (used when frontend proxies or browser hits /api/...)
$uri = preg_replace('#^/api#', '', $uri);
$uri = '/' . trim($uri, '/');

$routes = [
    // Auth
    'GET /auth/spotify_login'     => 'api/auth/spotify_login.php',
    'GET /auth/spotify_callback'  => 'api/auth/spotify_callback.php',
    'GET /auth/debug'             => 'api/auth/debug.php',
    'POST /auth/login'             => 'api/auth/login.php',
    'POST /auth/register'          => 'api/auth/register.php',
    'POST /auth/logout'            => 'api/auth/logout.php',

    // User
    'GET /user/profile'           => 'api/user/profile.php',
    'PUT /user/profile'           => 'api/user/profile.php',
    'POST /user/role'              => 'api/user/role.php',
    'GET /user/export'            => 'api/user/export.php',

    // Listener
    'GET /listener/overview'      => 'api/listener/overview.php',
    'GET /listener/top_tracks'    => 'api/listener/top_tracks.php',
    'GET /listener/top_artists'   => 'api/listener/top_artists.php',
    'GET /listener/trends'        => 'api/listener/trends.php',

    // Creator
    'GET /creator/overview'       => 'api/creator/overview.php',
    'GET /creator/track_performance'  => 'api/creator/track_performance.php',
    'GET /creator/audience_insights'  => 'api/creator/audience_insights.php',
    'GET /creator/growth_analytics'   => 'api/creator/growth_analytics.php',

    // Stats
    'GET /stats/uniqueness'       => 'api/stats/uniqueness.php',
];

$key = "$method $uri";
if (isset($routes[$key])) {
    require __DIR__ . '/' . $routes[$key];
    exit;
}

// Static files pass-through (for built-in dev server)
if ($method === 'GET' && file_exists(__DIR__ . $uri) && !is_dir(__DIR__ . $uri)) {
    return false;
}

jsonError("Route not found: $key", 404);
