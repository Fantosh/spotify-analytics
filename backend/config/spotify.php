<?php
define('SPOTIFY_CLIENT_ID',     ($_ENV['SPOTIFY_CLIENT_ID']     ?? getenv('SPOTIFY_CLIENT_ID'))     ?: 'YOUR_SPOTIFY_CLIENT_ID_HERE');
define('SPOTIFY_CLIENT_SECRET', ($_ENV['SPOTIFY_CLIENT_SECRET'] ?? getenv('SPOTIFY_CLIENT_SECRET')) ?: 'YOUR_SPOTIFY_CLIENT_SECRET_HERE');
define('SPOTIFY_REDIRECT_URI',  ($_ENV['SPOTIFY_REDIRECT_URI']  ?? getenv('SPOTIFY_REDIRECT_URI'))  ?: 'http://127.0.0.1:8000/api/auth/spotify_callback');
define('SPOTIFY_SCOPES', implode(' ', [
    'user-read-private',
    'user-read-email',
    'user-top-read',
    'user-read-recently-played',
    'user-library-read',
    'user-follow-read',
]));
define('SPOTIFY_AUTH_URL',  'https://accounts.spotify.com/authorize');
define('SPOTIFY_TOKEN_URL', 'https://accounts.spotify.com/api/token');
define('SPOTIFY_API_BASE',  'https://api.spotify.com/v1');
