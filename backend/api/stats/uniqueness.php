<?php
// GET /api/stats/uniqueness.php
// Returns uniqueness score + radar chart data + baseline comparison

require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';
require_once __DIR__ . '/../../services/UniquenessService.php';

setCorsHeaders();
$user = requireAuth();

// Return cached score if < 24h old
$db   = getDB();
$stmt = $db->prepare('SELECT * FROM uniqueness_scores WHERE user_id = :uid');
$stmt->execute([':uid' => $user['id']]);
$cached = $stmt->fetch();

$needsRecompute = !$cached || ((time() - strtotime($cached['computed_at'])) > 86400);

if ($needsRecompute) {
    $result = UniquenessService::computeScore($user['id']);
} else {
    $result = [
        'overall_score' => (float)$cached['overall_score'],
        'percentile'    => (float)$cached['percentile'],
        'radar_data'    => [
            ['subject' => 'Acousticness',     'value' => (float)$cached['acousticness_score'],     'global' => 35],
            ['subject' => 'Danceability',     'value' => (float)$cached['danceability_score'],     'global' => 65],
            ['subject' => 'Energy',           'value' => (float)$cached['energy_score'],           'global' => 62],
            ['subject' => 'Instrumentalness', 'value' => (float)$cached['instrumentalness_score'], 'global' => 15],
            ['subject' => 'Liveness',         'value' => (float)$cached['liveness_score'],         'global' => 19],
            ['subject' => 'Valence',          'value' => (float)$cached['valence_score'],          'global' => 50],
        ],
    ];
}

// ── Taste groups (simple genre-based matching) ─────────────
$genreStmt = $db->prepare('
    SELECT genre FROM user_genre_distribution
    WHERE user_id = :uid AND time_range = \'medium_term\'
    ORDER BY percentage DESC LIMIT 3
');
$genreStmt->execute([':uid' => $user['id']]);
$topGenres = array_column($genreStmt->fetchAll(), 'genre');

// Derive taste group labels
$tasteGroups = array_map(fn($g) => [
    'name'  => ucwords($g),
    'match' => rand(78, 96), // placeholder – would be real user-cluster match
], $topGenres);

$result['taste_groups'] = $tasteGroups;

jsonResponse($result);
