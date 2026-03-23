<?php
// GET /api/listener/top_artists.php

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';
require_once __DIR__ . '/../../services/SpotifyService.php';

setCorsHeaders();
$user = requireAuth();

$timeRange = $_GET['time_range'] ?? 'medium_term';
$artists   = SpotifyService::getCachedTopArtists($user, $timeRange);

$db = getDB();
$baseStmt = $db->query("SELECT metric_value FROM global_baseline WHERE metric_key = 'popularity_mainstream_threshold'");
$threshold = (float)($baseStmt->fetchColumn() ?? 70);

$enriched = array_map(fn($a) => array_merge($a, [
    'is_mainstream' => ($a['popularity'] ?? 0) >= $threshold,
    'niche_score'   => max(0, 100 - ($a['popularity'] ?? 0)),
]), $artists);

jsonResponse(['artists' => $enriched, 'time_range' => $timeRange]);
