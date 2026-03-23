<?php
// GET /api/listener/top_tracks.php

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';
require_once __DIR__ . '/../../services/SpotifyService.php';

setCorsHeaders();
$user = requireAuth();

$timeRange = $_GET['time_range'] ?? 'medium_term';
$tracks    = SpotifyService::getCachedTopTracks($user, $timeRange);

// Attach audio features
$db   = getDB();
$ids  = array_column($tracks, 'spotify_track_id');

$features = [];
if (!empty($ids)) {
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stmt = $db->prepare("SELECT * FROM audio_features WHERE spotify_track_id IN ($placeholders)");
    $stmt->execute($ids);
    foreach ($stmt->fetchAll() as $f) {
        $features[$f['spotify_track_id']] = $f;
    }
}

// Attach global baseline for popularity comparison
$baseStmt = $db->query("SELECT metric_value FROM global_baseline WHERE metric_key = 'popularity_mainstream_threshold'");
$mainstreamThreshold = (float)($baseStmt->fetchColumn() ?? 70);

$enriched = array_map(function ($t) use ($features, $mainstreamThreshold) {
    $f = $features[$t['spotify_track_id']] ?? [];
    return array_merge($t, [
        'audio_features'     => $f,
        'is_mainstream'      => ($t['popularity'] ?? 0) >= $mainstreamThreshold,
        'mainstream_threshold' => $mainstreamThreshold,
    ]);
}, $tracks);

jsonResponse(['tracks' => $enriched, 'time_range' => $timeRange]);
