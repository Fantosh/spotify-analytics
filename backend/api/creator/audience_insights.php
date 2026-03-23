<?php
// GET /api/creator/audience_insights.php
require_once __DIR__ . '/../../config/app.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../middleware/auth.php';
setCorsHeaders();
$user = requireAuth();
$db   = getDB();

$stmt = $db->prepare('
    SELECT country_code, country_name, listener_count,
           age_group_18_24, age_group_25_34, age_group_35_44, age_group_45_plus,
           gender_male, gender_female, gender_other
    FROM creator_audience
    WHERE user_id = :uid
    ORDER BY listener_count DESC
');
$stmt->execute([':uid' => $user['id']]);
$rows = $stmt->fetchAll();

// Aggregate gender/age totals
$totalListeners = array_sum(array_column($rows, 'listener_count'));
$gender = ['male' => 0, 'female' => 0, 'other' => 0];
$age    = ['18-24' => 0, '25-34' => 0, '35-44' => 0, '45+' => 0];
foreach ($rows as $r) {
    $w = $r['listener_count'] / max($totalListeners, 1);
    $gender['male']   += $r['gender_male']   * $w;
    $gender['female'] += $r['gender_female'] * $w;
    $gender['other']  += $r['gender_other']  * $w;
    $age['18-24'] += $r['age_group_18_24'] * $w;
    $age['25-34'] += $r['age_group_25_34'] * $w;
    $age['35-44'] += $r['age_group_35_44'] * $w;
    $age['45+']   += $r['age_group_45_plus'] * $w;
}

jsonResponse([
    'countries' => $rows,
    'gender'    => $gender,
    'age'       => $age,
    'total_listeners' => $totalListeners,
]);
