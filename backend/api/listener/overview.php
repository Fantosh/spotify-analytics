<?php
// GET /api/listener/overview.php
// Returns metric cards + top-10 tracks + genre distribution + listening over time

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';
require_once __DIR__ . '/../../services/SpotifyService.php';

setCorsHeaders();
$user = requireAuth();

$timeRange = $_GET['time_range'] ?? 'medium_term';

// ── 1. Top tracks (cached) ────────────────────────────────
$topTracks = SpotifyService::getCachedTopTracks($user, $timeRange);

// ── 2. Top artists (cached) ───────────────────────────────
$topArtists = SpotifyService::getCachedTopArtists($user, $timeRange);

// ── 3. Genre distribution ─────────────────────────────────
$db = getDB();
$genreStmt = $db->prepare('
    SELECT genre, percentage, track_count
    FROM user_genre_distribution
    WHERE user_id = :uid AND time_range = :tr
    ORDER BY percentage DESC
    LIMIT 8
');
$genreStmt->execute([':uid' => $user['id'], ':tr' => $timeRange]);
$genres = $genreStmt->fetchAll();

// If no cached genres, compute from artists
if (empty($genres)) {
    $allGenres = [];
    foreach ($topArtists as $artist) {
        $artistGenres = is_array($artist['genres']) ? $artist['genres'] : [];
        foreach ($artistGenres as $g) {
            $allGenres[$g] = ($allGenres[$g] ?? 0) + 1;
        }
    }
    arsort($allGenres);
    $total = array_sum($allGenres);

    if ($total > 0) {
        $upsertGenre = $db->prepare('
            INSERT INTO user_genre_distribution (user_id, genre, percentage, track_count, time_range, updated_at)
            VALUES (:uid, :genre, :pct, :cnt, :tr, NOW())
            ON CONFLICT (user_id, genre, time_range) DO UPDATE SET
                percentage = EXCLUDED.percentage, track_count = EXCLUDED.track_count, updated_at = NOW()
        ');
        foreach (array_slice($allGenres, 0, 8, true) as $g => $cnt) {
            $pct = round(($cnt / $total) * 100, 1);
            $upsertGenre->execute([':uid' => $user['id'], ':genre' => $g, ':pct' => $pct, ':cnt' => $cnt, ':tr' => $timeRange]);
            $genres[] = ['genre' => $g, 'percentage' => $pct, 'track_count' => $cnt];
        }
    }
}

// ── 4. Listening over time ────────────────────────────────
$histStmt = $db->prepare('
    SELECT month_year, hours, track_count, artist_count
    FROM listening_history
    WHERE user_id = :uid
    ORDER BY month_year DESC
    LIMIT 7
');
$histStmt->execute([':uid' => $user['id']]);
$history = array_reverse($histStmt->fetchAll());

// ── 5. Metric card values ─────────────────────────────────
$totalHours      = array_sum(array_column($history, 'hours'));
$topArtistName   = $topArtists[0]['artist_name'] ?? 'N/A';
$topTrackName    = $topTracks[0]['track_name']   ?? 'N/A';
$uniqueArtistCnt = count(array_unique(array_column($topArtists, 'artist_name')));

// ── 6. Baseline comparison ────────────────────────────────
$baseStmt = $db->query("SELECT metric_key, metric_value FROM global_baseline WHERE metric_key IN ('avg_listening_hours_month','avg_unique_artists_month')");
$baseline = [];
foreach ($baseStmt->fetchAll() as $row) $baseline[$row['metric_key']] = (float)$row['metric_value'];

$avgHours       = $baseline['avg_listening_hours_month'] ?? 42;
$avgArtists     = $baseline['avg_unique_artists_month']  ?? 35;
$hoursVsAvg     = $avgHours > 0   ? round((($totalHours   / max($avgHours,   1)) - 1) * 100) : 0;
$artistsVsAvg   = $avgArtists > 0 ? round((($uniqueArtistCnt / max($avgArtists, 1)) - 1) * 100) : 0;

jsonResponse([
    'metrics' => [
        'listening_hours'    => $totalHours,
        'listening_hours_vs_avg' => $hoursVsAvg,
        'top_artist'         => $topArtistName,
        'top_artist_plays'   => $topArtists[0]['play_count'] ?? 0,
        'top_track'          => $topTrackName,
        'top_track_plays'    => $topTracks[0]['play_count']  ?? 0,
        'unique_artists'     => $uniqueArtistCnt,
        'unique_artists_vs_avg' => $artistsVsAvg,
    ],
    'top_tracks'   => array_slice($topTracks, 0, 10),
    'genres'       => $genres,
    'history'      => $history,
    'time_range'   => $timeRange,
]);
