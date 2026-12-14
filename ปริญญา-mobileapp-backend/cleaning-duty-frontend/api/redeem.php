<?php
/**
 * redeem.php — รับคำขอแลกรางวัลของสมาชิก (M10)
 *
 * ตรวจที่ Server ว่า: มีของรางวัลนั้นจริง, ยังมีสต็อก, และเครดิตพอ
 * (สำคัญ: ห้ามเชื่อตัวเลข "ราคา" ที่ browser ส่งมา — ต้องอ่านราคาจากข้อมูลฝั่ง Server เสมอ)
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

$errors  = [];
$rewards = mock_rewards();

$id = input_string('reward');
if (!isset($rewards[$id])) {
    $errors['reward'] = 'ไม่พบของรางวัล';
} else {
    $r = $rewards[$id];
    $balance = mock_balance(ME);
    if ($r['stock'] <= 0) {
        $errors['reward'] = 'ของรางวัลนี้หมดสต็อก';
    } elseif ($balance < $r['cost']) {
        $errors['reward'] = 'เครดิตไม่พอ ขาดอีก ' . ($r['cost'] - $balance) . ' เครดิต';
    }
}

finish_if_invalid($errors);

respond_ok('ส่งคำขอแลกรางวัล', [
    ['ของรางวัล', $rewards[$id]['name']],
    ['เครดิตที่ใช้', $rewards[$id]['cost'] . ' แต้ม'],
    ['เครดิตคงเหลือก่อนแลก', mock_balance(ME) . ' แต้ม'],
]);
