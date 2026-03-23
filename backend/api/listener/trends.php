<?php
// GET /api/listener/trends.php

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';

setCorsHeaders();
$user = requireAuth();

$db  = getDB();
$uid = $user['id'];

// Monthly listening history
$histStmt = $db->prepare('
    SELECT month_year, hours, track_count, artist_count
    FROM listening_history
    WHERE user_id = :uid
    ORDER BY month_year ASC
    LIMIT 12
');
$histStmt->execute([':uid' => $uid]);
$history = $histStmt->fetchAll();

// Genre over time (last 3 snapshots approximation)
$genreStmt = $db->prepare('
    SELECT genre, percentage, time_range
    FROM user_genre_distribution
    WHERE user_id = :uid
    ORDER BY time_range, percentage DESC
');
$genreStmt->execute([':uid' => $uid]);
$genres = $genreStmt->fetchAll();

// Global average for comparison
$baseStmt = $db->query("SELECT metric_key, metric_value FROM global_baseline WHERE metric_key IN ('avg_listening_hours_month','avg_unique_artists_month','avg_genres_month')");
$baseline = [];
foreach ($baseStmt->fetchAll() as $r) $baseline[$r['metric_key']] = (float)$r['metric_value'];

jsonResponse([
    'history'  => $history,
    'genres'   => $genres,
    'baseline' => $baseline,
]);
