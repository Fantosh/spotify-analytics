<?php
// GET /api/auth/debug
// Quick diagnostic — visit in browser to see PHP config status
// DELETE THIS FILE before going to production

require_once __DIR__ . '/../../config/app.php';
setCorsHeaders();

$results = [];

// 1. Check allow_url_fopen
$results['allow_url_fopen'] = ini_get('allow_url_fopen') ? 'ON ✓' : 'OFF ✗ — MUST BE ON';

// 2. Check env vars loaded
$results['SPOTIFY_CLIENT_ID']     = defined('SPOTIFY_CLIENT_ID')
    ? (SPOTIFY_CLIENT_ID === 'YOUR_SPOTIFY_CLIENT_ID_HERE' ? '⚠ Still placeholder!' : '✓ Set (' . substr(SPOTIFY_CLIENT_ID,0,6) . '…)')
    : '✗ Not defined';

require_once __DIR__ . '/../../config/spotify.php';
$results['SPOTIFY_CLIENT_ID_2']   = SPOTIFY_CLIENT_ID === 'YOUR_SPOTIFY_CLIENT_ID_HERE'
    ? '⚠ Still placeholder — .env not loading!' : '✓ Set (' . substr(SPOTIFY_CLIENT_ID,0,6) . '…)';
$results['SPOTIFY_REDIRECT_URI']  = SPOTIFY_REDIRECT_URI;
$results['FRONTEND_URL']          = FRONTEND_URL;

// 3. Try HTTPS request to Spotify
$ctx = stream_context_create([
    'http' => ['method'=>'GET','timeout'=>10,'ignore_errors'=>true],
    'ssl'  => ['verify_peer'=>false,'verify_peer_name'=>false],
]);
$r = @file_get_contents('https://accounts.spotify.com/', false, $ctx);
$results['https_to_spotify'] = ($r !== false) ? '✓ HTTPS works' : '✗ HTTPS blocked — check firewall/allow_url_fopen';

// 4. PHP version
$results['php_version'] = PHP_VERSION;

// 5. Extensions
$results['openssl'] = extension_loaded('openssl') ? 'loaded ✓' : 'NOT loaded ✗';
$results['pdo_pgsql'] = extension_loaded('pdo_pgsql') ? 'loaded ✓' : 'NOT loaded ✗';
$results['curl'] = extension_loaded('curl') ? 'loaded (not needed)' : 'NOT loaded (that is fine — we use file_get_contents)';

echo '<pre style="font-family:monospace;font-size:14px;background:#111;color:#eee;padding:24px;margin:0">';
echo "=== Spotify Analytics Debug ===\n\n";
foreach ($results as $k => $v) {
    echo str_pad($k, 30) . " : $v\n";
}
echo "\n=== Raw .env check ===\n";
$envPath = __DIR__ . '/../../.env';
echo "Path: $envPath\n";
echo "Exists: " . (file_exists($envPath) ? 'YES' : 'NO') . "\n";
if (file_exists($envPath)) {
    $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $l) {
        if (str_starts_with(trim($l),'#')) continue;
        // Mask secrets
        if (preg_match('/SECRET|PASS/i',$l)) {
            [$k] = explode('=',$l,2);
            echo trim($k) . "=***masked***\n";
        } else {
            echo trim($l) . "\n";
        }
    }
}
echo '</pre>';
