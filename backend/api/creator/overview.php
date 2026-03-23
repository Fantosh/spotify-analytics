<?php
// GET /api/creator/overview.php

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';

setCorsHeaders();
$user = requireAuth();

$db  = getDB();
$uid = $user['id'];

// Total streams + saves
$streamStmt = $db->prepare('
    SELECT
        COALESCE(SUM(streams), 0)      AS total_streams,
        COALESCE(SUM(saves), 0)        AS total_saves,
        COALESCE(SUM(playlist_adds),0) AS total_playlist_adds,
        COUNT(DISTINCT spotify_track_id) AS track_count
    FROM creator_track_streams
    WHERE user_id = :uid
');
$streamStmt->execute([':uid' => $uid]);
$totals = $streamStmt->fetch();

// Recent monthly breakdown (last 6 months)
$monthlyStmt = $db->prepare('
    SELECT month_year,
           SUM(streams) AS streams,
           SUM(saves) AS saves
    FROM creator_track_streams
    WHERE user_id = :uid
    GROUP BY month_year
    ORDER BY month_year DESC
    LIMIT 6
');
$monthlyStmt->execute([':uid' => $uid]);
$monthly = array_reverse($monthlyStmt->fetchAll());

// Audience count
$audStmt = $db->prepare('SELECT COALESCE(SUM(listener_count), 0) AS total_listeners FROM creator_audience WHERE user_id = :uid');
$audStmt->execute([':uid' => $uid]);
$totalListeners = (int)$audStmt->fetchColumn();

jsonResponse([
    'metrics' => array_merge($totals, ['total_listeners' => $totalListeners]),
    'monthly' => $monthly,
]);
