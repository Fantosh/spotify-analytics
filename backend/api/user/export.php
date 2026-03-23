<?php
// GET /api/user/export.php
// Returns all user data as JSON for export (CSV/JSON download)

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';

setCorsHeaders();
$user = requireAuth();

$db    = getDB();
$uid   = $user['id'];
$format = $_GET['format'] ?? 'json'; // json | csv
$section = $_GET['section'] ?? 'all'; // all | tracks | artists | genres | history

// ── Profile ────────────────────────────────────────────────
$profile = [
    'id'           => $user['id'],
    'email'        => $user['email'],
    'display_name' => $user['display_name'],
    'avatar_url'   => $user['avatar_url'],
    'role'         => $user['role'],
    'spotify_id'   => $user['spotify_id'],
    'member_since' => $user['created_at'],
];

// ── Top Tracks ─────────────────────────────────────────────
$tracksStmt = $db->prepare('
    SELECT rank_position, track_name, artist_name, album_name,
           duration_ms, popularity, play_count, time_range, cached_at
    FROM cached_top_tracks
    WHERE user_id = :uid
    ORDER BY time_range, rank_position
');
$tracksStmt->execute([':uid' => $uid]);
$tracks = $tracksStmt->fetchAll();

// ── Top Artists ────────────────────────────────────────────
$artistsStmt = $db->prepare('
    SELECT rank_position, artist_name, popularity, followers,
           genres, play_count, time_range, cached_at
    FROM cached_top_artists
    WHERE user_id = :uid
    ORDER BY time_range, rank_position
');
$artistsStmt->execute([':uid' => $uid]);
$artists = $artistsStmt->fetchAll();

// ── Genre Distribution ─────────────────────────────────────
$genreStmt = $db->prepare('
    SELECT genre, percentage, track_count, time_range
    FROM user_genre_distribution
    WHERE user_id = :uid
    ORDER BY time_range, percentage DESC
');
$genreStmt->execute([':uid' => $uid]);
$genres = $genreStmt->fetchAll();

// ── Listening History ──────────────────────────────────────
$histStmt = $db->prepare('
    SELECT month_year, hours, track_count, artist_count
    FROM listening_history
    WHERE user_id = :uid
    ORDER BY month_year DESC
');
$histStmt->execute([':uid' => $uid]);
$history = $histStmt->fetchAll();

// ── Uniqueness Score ───────────────────────────────────────
$uniqueStmt = $db->prepare('SELECT * FROM uniqueness_scores WHERE user_id = :uid');
$uniqueStmt->execute([':uid' => $uid]);
$uniqueness = $uniqueStmt->fetch() ?: null;

// ── Audio Features Summary ─────────────────────────────────
$audioStmt = $db->prepare('
    SELECT
        ROUND(AVG(af.danceability)::numeric, 4)     AS avg_danceability,
        ROUND(AVG(af.energy)::numeric, 4)           AS avg_energy,
        ROUND(AVG(af.acousticness)::numeric, 4)     AS avg_acousticness,
        ROUND(AVG(af.instrumentalness)::numeric, 4) AS avg_instrumentalness,
        ROUND(AVG(af.liveness)::numeric, 4)         AS avg_liveness,
        ROUND(AVG(af.valence)::numeric, 4)          AS avg_valence,
        ROUND(AVG(af.tempo)::numeric, 2)            AS avg_tempo,
        COUNT(*)                                     AS tracks_analysed
    FROM cached_top_tracks ct
    JOIN audio_features af ON af.spotify_track_id = ct.spotify_track_id
    WHERE ct.user_id = :uid
');
$audioStmt->execute([':uid' => $uid]);
$audioSummary = $audioStmt->fetch();

// ── Global Spotify Baseline (for comparison) ──────────────
$baseStmt = $db->query("SELECT metric_key, metric_value, description FROM global_baseline ORDER BY metric_key");
$baselineRows = $baseStmt->fetchAll();
$baseline = [];
foreach ($baselineRows as $r) {
    $baseline[$r['metric_key']] = ['value' => $r['metric_value'], 'description' => $r['description']];
}

$export = [
    'exported_at'  => (new DateTimeImmutable())->format('c'),
    'export_note'  => 'Exported from Spotify Analytics. Spotify public baseline data included for comparison.',
    'profile'      => $profile,
    'audio_summary'=> $audioSummary,
    'spotify_global_baseline' => $baseline,
    'top_tracks'   => $tracks,
    'top_artists'  => $artists,
    'genres'       => $genres,
    'history'      => $history,
    'uniqueness'   => $uniqueness,
];

if ($format === 'csv') {
    // Flatten to CSV based on section
    header('Content-Type: text/csv');
    header('Content-Disposition: attachment; filename="spotify_analytics_' . $section . '_' . date('Y-m-d') . '.csv"');
    ob_clean();

    $out = fopen('php://output', 'w');
    if ($section === 'tracks' || $section === 'all') {
        fputcsv($out, ['=== TOP TRACKS ===']);
        if (!empty($tracks)) {
            fputcsv($out, array_keys($tracks[0]));
            foreach ($tracks as $r) fputcsv($out, $r);
        }
        fputcsv($out, []);
    }
    if ($section === 'artists' || $section === 'all') {
        fputcsv($out, ['=== TOP ARTISTS ===']);
        if (!empty($artists)) {
            fputcsv($out, array_keys($artists[0]));
            foreach ($artists as $r) fputcsv($out, $r);
        }
        fputcsv($out, []);
    }
    if ($section === 'genres' || $section === 'all') {
        fputcsv($out, ['=== GENRE DISTRIBUTION ===']);
        if (!empty($genres)) {
            fputcsv($out, array_keys($genres[0]));
            foreach ($genres as $r) fputcsv($out, $r);
        }
        fputcsv($out, []);
    }
    if ($section === 'history' || $section === 'all') {
        fputcsv($out, ['=== LISTENING HISTORY ===']);
        if (!empty($history)) {
            fputcsv($out, array_keys($history[0]));
            foreach ($history as $r) fputcsv($out, $r);
        }
    }
    fclose($out);
    exit;
}

// Default: JSON
jsonResponse($export);
