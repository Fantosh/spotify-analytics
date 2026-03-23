<?php
// GET /api/creator/growth_analytics.php
require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';
setCorsHeaders();
$user = requireAuth();
$db   = getDB();

$stmt = $db->prepare('
    SELECT month_year,
           SUM(streams) AS streams,
           SUM(saves)   AS saves,
           SUM(playlist_adds) AS playlist_adds
    FROM creator_track_streams
    WHERE user_id = :uid
    GROUP BY month_year
    ORDER BY month_year ASC
    LIMIT 12
');
$stmt->execute([':uid' => $user['id']]);
$monthly = $stmt->fetchAll();

// Simple MoM growth
$growth = [];
for ($i = 1; $i < count($monthly); $i++) {
    $prev = (int)$monthly[$i-1]['streams'];
    $curr = (int)$monthly[$i]['streams'];
    $growth[] = [
        'month'   => $monthly[$i]['month_year'],
        'streams' => $curr,
        'mom_pct' => $prev > 0 ? round((($curr - $prev) / $prev) * 100, 1) : 0,
    ];
}

jsonResponse(['monthly' => $monthly, 'growth' => $growth]);
