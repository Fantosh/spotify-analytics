<?php
// ============================================================
//  UniquenessService  –  computes how unique a user's taste is
// ============================================================

require_once __DIR__ . '/../config/database.php';

class UniquenessService {

    /**
     * Compute + persist uniqueness score for a user.
     * Returns the score row.
     */
    public static function computeScore(string $userId): array {
        $db = getDB();

        // ── 1. User's average audio features ─────────────────
        $stmt = $db->prepare('
            SELECT
                AVG(af.danceability)     AS danceability,
                AVG(af.energy)           AS energy,
                AVG(af.acousticness)     AS acousticness,
                AVG(af.instrumentalness) AS instrumentalness,
                AVG(af.liveness)         AS liveness,
                AVG(af.valence)          AS valence
            FROM cached_top_tracks ct
            JOIN audio_features af ON af.spotify_track_id = ct.spotify_track_id
            WHERE ct.user_id = :uid
        ');
        $stmt->execute([':uid' => $userId]);
        $userAvg = $stmt->fetch();

        // ── 2. Global baseline ────────────────────────────────
        $baselineStmt = $db->query("
            SELECT metric_key, metric_value FROM global_baseline
            WHERE metric_key LIKE 'avg_%'
        ");
        $baseline = [];
        foreach ($baselineStmt->fetchAll() as $row) {
            $baseline[$row['metric_key']] = (float)$row['metric_value'];
        }

        // ── 3. Per-feature deviation score (0-100) ─────────────
        //  More deviation from global average = more unique
        $features = ['danceability', 'energy', 'acousticness', 'instrumentalness', 'liveness', 'valence'];
        $scores   = [];
        foreach ($features as $feat) {
            $userVal     = (float)($userAvg[$feat] ?? 0.5);
            $globalAvg   = $baseline["avg_{$feat}"] ?? 0.5;
            $deviation   = abs($userVal - $globalAvg);  // 0–1 range
            $scores[$feat] = min(100, round($deviation * 200, 2)); // scale to 0-100
        }

        // ── 4. Artist obscurity bonus ──────────────────────────
        $obscurityStmt = $db->prepare('
            SELECT AVG(100 - popularity) AS avg_obscurity
            FROM cached_top_artists
            WHERE user_id = :uid AND time_range = \'medium_term\'
        ');
        $obscurityStmt->execute([':uid' => $userId]);
        $obscurity = (float)($obscurityStmt->fetchColumn() ?? 30);

        // ── 5. Weighted overall score ──────────────────────────
        $avgFeatureScore = count($scores) > 0 ? array_sum($scores) / count($scores) : 50;
        $overall         = round(($avgFeatureScore * 0.6) + ($obscurity * 0.4), 2);
        $overall         = max(0, min(100, $overall));

        // ── 6. Percentile vs all stored users ─────────────────
        $pctStmt = $db->query('
            SELECT COUNT(*) FROM uniqueness_scores WHERE overall_score < ' . $overall
        );
        $totalStmt = $db->query('SELECT COUNT(*) FROM uniqueness_scores');
        $below     = (int)$pctStmt->fetchColumn();
        $total     = (int)$totalStmt->fetchColumn();
        $percentile = $total > 0 ? round(($below / $total) * 100, 1) : 50.0;

        // ── 7. Persist ─────────────────────────────────────────
        $upsert = $db->prepare('
            INSERT INTO uniqueness_scores
                (user_id, overall_score, danceability_score, energy_score,
                 acousticness_score, instrumentalness_score, liveness_score,
                 valence_score, percentile, computed_at)
            VALUES (:uid, :os, :da, :en, :ac, :in, :li, :va, :pc, NOW())
            ON CONFLICT (user_id) DO UPDATE SET
                overall_score          = EXCLUDED.overall_score,
                danceability_score     = EXCLUDED.danceability_score,
                energy_score           = EXCLUDED.energy_score,
                acousticness_score     = EXCLUDED.acousticness_score,
                instrumentalness_score = EXCLUDED.instrumentalness_score,
                liveness_score         = EXCLUDED.liveness_score,
                valence_score          = EXCLUDED.valence_score,
                percentile             = EXCLUDED.percentile,
                computed_at            = NOW()
        ');
        $upsert->execute([
            ':uid' => $userId,        ':os' => $overall,
            ':da'  => $scores['danceability'],
            ':en'  => $scores['energy'],
            ':ac'  => $scores['acousticness'],
            ':in'  => $scores['instrumentalness'],
            ':li'  => $scores['liveness'],
            ':va'  => $scores['valence'],
            ':pc'  => $percentile,
        ]);

        // Return radar-chart-ready data
        return [
            'overall_score' => $overall,
            'percentile'    => $percentile,
            'user_averages' => $userAvg,
            'radar_data'    => [
                ['subject' => 'Acousticness',     'value' => round((float)($userAvg['acousticness']     ?? 0.35) * 100, 1), 'global' => round($baseline['avg_acousticness']     * 100, 1)],
                ['subject' => 'Danceability',     'value' => round((float)($userAvg['danceability']     ?? 0.65) * 100, 1), 'global' => round($baseline['avg_danceability']     * 100, 1)],
                ['subject' => 'Energy',           'value' => round((float)($userAvg['energy']           ?? 0.62) * 100, 1), 'global' => round($baseline['avg_energy']           * 100, 1)],
                ['subject' => 'Instrumentalness', 'value' => round((float)($userAvg['instrumentalness'] ?? 0.15) * 100, 1), 'global' => round($baseline['avg_instrumentalness'] * 100, 1)],
                ['subject' => 'Liveness',         'value' => round((float)($userAvg['liveness']         ?? 0.19) * 100, 1), 'global' => round($baseline['avg_liveness']         * 100, 1)],
                ['subject' => 'Valence',          'value' => round((float)($userAvg['valence']          ?? 0.50) * 100, 1), 'global' => round($baseline['avg_valence']           * 100, 1)],
            ],
            'feature_scores' => $scores,
        ];
    }
}
