<?php
// GET /api/creator/track_performance.php
require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';
setCorsHeaders();
$user = requireAuth();
$db   = getDB();

$stmt = $db->prepare('
    SELECT track_name, spotify_track_id,
           SUM(streams) AS total_streams,
           SUM(saves)   AS total_saves,
           SUM(playlist_adds) AS total_playlist_adds,
           MAX(month_year) AS latest_month
    FROM creator_track_streams
    WHERE user_id = :uid
    GROUP BY track_name, spotify_track_id
    ORDER BY total_streams DESC
    LIMIT 20
');
$stmt->execute([':uid' => $user['id']]);
$tracks = $stmt->fetchAll();

jsonResponse(['tracks' => $tracks]);
