<?php
// ============================================================
//  SpotifyService  –  wraps all Spotify API calls
//  Uses file_get_contents (no curl needed)
//  Windows-safe: handles missing CA bundle + allow_url_fopen
// ============================================================

require_once __DIR__ . '/../config/spotify.php';
require_once __DIR__ . '/../config/database.php';

class SpotifyService {

    // ── HTTP helpers ─────────────────────────────────────────

    /**
     * Build a stream context that works on Windows PHP.
     * Falls back to no SSL verification if CA bundle is missing.
     */
    private static function makeContext(string $method, array $headers, string $body = ''): mixed {
        $opts = [
            'http' => [
                'method'        => $method,
                'header'        => implode("\r\n", $headers),
                'content'       => $body,
                'ignore_errors' => true,   // get body even on 4xx
                'timeout'       => 20,
            ],
            'ssl' => [
                'verify_peer'       => true,
                'verify_peer_name'  => true,
            ],
        ];

        // On Windows, PHP often lacks a CA bundle — detect and disable SSL verify
        // as a fallback so the request still works (Spotify is trusted anyway).
        $caFile = ini_get('curl.cainfo') ?: ini_get('openssl.cafile') ?: '';
        if (!$caFile || !file_exists($caFile)) {
            // Try common Windows locations
            $candidates = [
                'C:/php/extras/ssl/cacert.pem',
                'C:/php/cacert.pem',
                dirname(PHP_BINARY) . '/extras/ssl/cacert.pem',
                dirname(PHP_BINARY) . '/cacert.pem',
            ];
            $found = false;
            foreach ($candidates as $c) {
                if (file_exists($c)) {
                    $opts['ssl']['cafile']          = $c;
                    $opts['ssl']['verify_peer']      = true;
                    $opts['ssl']['verify_peer_name'] = true;
                    $found = true;
                    break;
                }
            }
            if (!$found) {
                // No CA bundle anywhere — disable peer verification
                // (still encrypted, just not verified; acceptable for dev)
                $opts['ssl']['verify_peer']      = false;
                $opts['ssl']['verify_peer_name'] = false;
                $opts['ssl']['allow_self_signed'] = true;
            }
        }

        return stream_context_create($opts);
    }

    private static function httpPost(string $url, array $params, array $headers): array {
        $body    = http_build_query($params);
        $headers[] = 'Content-Length: ' . strlen($body);
        $context = self::makeContext('POST', $headers, $body);

        $result = @file_get_contents($url, false, $context);

        if ($result === false) {
            $err = error_get_last();
            error_log('[SpotifyService] POST failed: ' . ($err['message'] ?? 'unknown'));
            return ['_error' => 'network_error', '_msg' => $err['message'] ?? 'unknown'];
        }

        $decoded = json_decode($result, true);
        if ($decoded === null) {
            error_log('[SpotifyService] POST bad JSON: ' . substr($result, 0, 200));
            return ['_error' => 'bad_json', '_raw' => substr($result, 0, 500)];
        }
        return $decoded;
    }

    private static function httpGet(string $url, string $accessToken): array {
        $context = self::makeContext('GET', [
            "Authorization: Bearer $accessToken",
            'Accept: application/json',
        ]);

        $result = @file_get_contents($url, false, $context);

        // Parse HTTP status from response headers
        $status = 200;
        if (!empty($http_response_header)) {
            preg_match('#HTTP/\S+\s+(\d+)#', $http_response_header[0], $m);
            $status = (int)($m[1] ?? 200);
        }

        if ($result === false || $status >= 400) {
            return ['_error' => $status ?: 'network_error'];
        }
        return json_decode($result, true) ?? [];
    }

    // ── Token Management ────────────────────────────────────

    public static function getAccessToken(string $code): array {
        return self::postToken([
            'grant_type'   => 'authorization_code',
            'code'         => $code,
            'redirect_uri' => SPOTIFY_REDIRECT_URI,
        ]);
    }

    public static function refreshAccessToken(string $refreshToken): array {
        return self::postToken([
            'grant_type'    => 'refresh_token',
            'refresh_token' => $refreshToken,
        ]);
    }

    private static function postToken(array $params): array {
        $auth = base64_encode(SPOTIFY_CLIENT_ID . ':' . SPOTIFY_CLIENT_SECRET);
        return self::httpPost(SPOTIFY_TOKEN_URL, $params, [
            "Authorization: Basic $auth",
            'Content-Type: application/x-www-form-urlencoded',
        ]);
    }

    // ── Ensure token is fresh ────────────────────────────────

    public static function ensureFreshToken(array &$user): void {
        if (!$user['token_expires_at']) return;
        $expiresAt = new DateTimeImmutable($user['token_expires_at']);
        $now       = new DateTimeImmutable();
        if ($expiresAt > $now->modify('+60 seconds')) return;

        $tokens = self::refreshAccessToken($user['refresh_token']);
        if (empty($tokens['access_token'])) return;

        $newExpiry = $now->modify('+' . ($tokens['expires_in'] ?? 3600) . ' seconds')
                         ->format('Y-m-d H:i:s');
        $db = getDB();
        $db->prepare('UPDATE users SET access_token = :at, token_expires_at = :exp WHERE id = :id')
           ->execute([':at' => $tokens['access_token'], ':exp' => $newExpiry, ':id' => $user['id']]);
        $user['access_token']     = $tokens['access_token'];
        $user['token_expires_at'] = $newExpiry;
    }

    // ── Generic API Caller ───────────────────────────────────

    private static function apiGet(string $endpoint, string $accessToken): array {
        return self::httpGet(SPOTIFY_API_BASE . $endpoint, $accessToken);
    }

    // ── Spotify API Endpoints ────────────────────────────────

    public static function getMe(string $accessToken): array {
        return self::apiGet('/me', $accessToken);
    }

    public static function getTopTracks(string $accessToken, string $timeRange = 'medium_term', int $limit = 20): array {
        return self::apiGet("/me/top/tracks?time_range={$timeRange}&limit={$limit}", $accessToken);
    }

    public static function getTopArtists(string $accessToken, string $timeRange = 'medium_term', int $limit = 20): array {
        return self::apiGet("/me/top/artists?time_range={$timeRange}&limit={$limit}", $accessToken);
    }

    public static function getRecentlyPlayed(string $accessToken, int $limit = 50): array {
        return self::apiGet("/me/player/recently-played?limit={$limit}", $accessToken);
    }

    public static function getAudioFeatures(string $accessToken, array $trackIds): array {
        if (empty($trackIds)) return [];
        $ids = implode(',', array_slice($trackIds, 0, 100));
        $res = self::apiGet("/audio-features?ids={$ids}", $accessToken);
        return $res['audio_features'] ?? [];
    }

    // ── Caching Helpers ──────────────────────────────────────

    public static function getCachedTopTracks(array $user, string $timeRange = 'medium_term'): array {
        $db = getDB();
        self::ensureFreshToken($user);

        $stmt = $db->prepare('SELECT * FROM cached_top_tracks WHERE user_id = :uid AND time_range = :tr ORDER BY rank_position ASC');
        $stmt->execute([':uid' => $user['id'], ':tr' => $timeRange]);
        $rows = $stmt->fetchAll();

        if (!empty($rows) && ((time() - strtotime($rows[0]['cached_at'])) / 3600) < 6) {
            return $rows;
        }

        $fresh = self::getTopTracks($user['access_token'], $timeRange, 20);
        if (empty($fresh['items'])) return $rows;

        $recent     = self::getRecentlyPlayed($user['access_token'], 50);
        $playCounts = [];
        foreach ($recent['items'] ?? [] as $item) {
            $id = $item['track']['id'] ?? '';
            if ($id) $playCounts[$id] = ($playCounts[$id] ?? 0) + 1;
        }

        $upsert = $db->prepare('
            INSERT INTO cached_top_tracks
                (user_id, time_range, rank_position, spotify_track_id,
                 track_name, artist_name, album_name, duration_ms,
                 popularity, album_image_url, play_count, cached_at)
            VALUES (:uid,:tr,:rk,:sid,:tn,:an,:aln,:dur,:pop,:img,:pc,NOW())
            ON CONFLICT (user_id, time_range, rank_position) DO UPDATE SET
                spotify_track_id=EXCLUDED.spotify_track_id, track_name=EXCLUDED.track_name,
                artist_name=EXCLUDED.artist_name, album_name=EXCLUDED.album_name,
                duration_ms=EXCLUDED.duration_ms, popularity=EXCLUDED.popularity,
                album_image_url=EXCLUDED.album_image_url, play_count=EXCLUDED.play_count,
                cached_at=NOW()
        ');

        $result = [];
        foreach ($fresh['items'] as $i => $track) {
            $upsert->execute([
                ':uid'=>$user['id'], ':tr'=>$timeRange, ':rk'=>$i+1,
                ':sid'=>$track['id'], ':tn'=>$track['name'],
                ':an'=>$track['artists'][0]['name'] ?? '',
                ':aln'=>$track['album']['name'] ?? '',
                ':dur'=>$track['duration_ms'] ?? 0,
                ':pop'=>$track['popularity'] ?? 0,
                ':img'=>$track['album']['images'][1]['url'] ?? $track['album']['images'][0]['url'] ?? '',
                ':pc'=>$playCounts[$track['id']] ?? 0,
            ]);
            $result[] = [
                'user_id'=>$user['id'], 'time_range'=>$timeRange, 'rank_position'=>$i+1,
                'spotify_track_id'=>$track['id'], 'track_name'=>$track['name'],
                'artist_name'=>$track['artists'][0]['name'] ?? '',
                'album_name'=>$track['album']['name'] ?? '',
                'duration_ms'=>$track['duration_ms'] ?? 0,
                'popularity'=>$track['popularity'] ?? 0,
                'album_image_url'=>$track['album']['images'][1]['url'] ?? $track['album']['images'][0]['url'] ?? '',
                'play_count'=>$playCounts[$track['id']] ?? 0,
            ];
        }

        $trackIds = array_column($fresh['items'], 'id');
        $features = self::getAudioFeatures($user['access_token'], $trackIds);
        $featStmt = $db->prepare('
            INSERT INTO audio_features
                (spotify_track_id, danceability, energy, acousticness,
                 instrumentalness, liveness, valence, speechiness,
                 tempo, loudness, time_signature, key, mode, cached_at)
            VALUES (:id,:da,:en,:ac,:in,:li,:va,:sp,:te,:lo,:ts,:ke,:mo,NOW())
            ON CONFLICT (spotify_track_id) DO UPDATE SET
                danceability=EXCLUDED.danceability, energy=EXCLUDED.energy,
                acousticness=EXCLUDED.acousticness, instrumentalness=EXCLUDED.instrumentalness,
                liveness=EXCLUDED.liveness, valence=EXCLUDED.valence,
                speechiness=EXCLUDED.speechiness, tempo=EXCLUDED.tempo,
                loudness=EXCLUDED.loudness, cached_at=NOW()
        ');
        foreach ($features as $f) {
            if (!$f || isset($f['_error'])) continue;
            $featStmt->execute([
                ':id'=>$f['id'],':da'=>$f['danceability'],':en'=>$f['energy'],
                ':ac'=>$f['acousticness'],':in'=>$f['instrumentalness'],':li'=>$f['liveness'],
                ':va'=>$f['valence'],':sp'=>$f['speechiness'],':te'=>$f['tempo'],
                ':lo'=>$f['loudness'],':ts'=>$f['time_signature'],':ke'=>$f['key'],':mo'=>$f['mode'],
            ]);
        }
        return $result;
    }

    public static function getCachedTopArtists(array $user, string $timeRange = 'medium_term'): array {
        $db = getDB();
        self::ensureFreshToken($user);

        $stmt = $db->prepare('SELECT * FROM cached_top_artists WHERE user_id = :uid AND time_range = :tr ORDER BY rank_position ASC');
        $stmt->execute([':uid' => $user['id'], ':tr' => $timeRange]);
        $rows = $stmt->fetchAll();

        if (!empty($rows) && ((time() - strtotime($rows[0]['cached_at'])) / 3600) < 6) {
            return $rows;
        }

        $fresh = self::getTopArtists($user['access_token'], $timeRange, 20);
        if (empty($fresh['items'])) return $rows;

        $upsert = $db->prepare('
            INSERT INTO cached_top_artists
                (user_id, time_range, rank_position, spotify_artist_id,
                 artist_name, genres, popularity, followers, image_url, cached_at)
            VALUES (:uid,:tr,:rk,:sid,:an,:gen,:pop,:fol,:img,NOW())
            ON CONFLICT (user_id, time_range, rank_position) DO UPDATE SET
                spotify_artist_id=EXCLUDED.spotify_artist_id, artist_name=EXCLUDED.artist_name,
                genres=EXCLUDED.genres, popularity=EXCLUDED.popularity,
                followers=EXCLUDED.followers, image_url=EXCLUDED.image_url, cached_at=NOW()
        ');

        $result = [];
        foreach ($fresh['items'] as $i => $artist) {
            $genres = '{' . implode(',', array_map(fn($g) => '"' . addslashes($g) . '"', $artist['genres'] ?? [])) . '}';
            $upsert->execute([
                ':uid'=>$user['id'],':tr'=>$timeRange,':rk'=>$i+1,
                ':sid'=>$artist['id'],':an'=>$artist['name'],':gen'=>$genres,
                ':pop'=>$artist['popularity'] ?? 0,
                ':fol'=>$artist['followers']['total'] ?? 0,
                ':img'=>$artist['images'][1]['url'] ?? $artist['images'][0]['url'] ?? '',
            ]);
            $result[] = [
                'user_id'=>$user['id'],'time_range'=>$timeRange,'rank_position'=>$i+1,
                'spotify_artist_id'=>$artist['id'],'artist_name'=>$artist['name'],
                'genres'=>$artist['genres'] ?? [],'popularity'=>$artist['popularity'] ?? 0,
                'followers'=>$artist['followers']['total'] ?? 0,
                'image_url'=>$artist['images'][1]['url'] ?? $artist['images'][0]['url'] ?? '',
            ];
        }
        return $result;
    }
}
