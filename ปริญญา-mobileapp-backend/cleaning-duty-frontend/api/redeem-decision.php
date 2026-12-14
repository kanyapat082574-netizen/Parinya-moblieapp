<?php
/**
 * redeem-decision.php — ผู้ดูแลอนุมัติ/ไม่อนุมัติคำขอแลกรางวัล (A07)
 * approve → ไม่ต้องมีเหตุผล | reject → ต้องมีเหตุผล 3–200 ตัวอักษร
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

$errors   = [];
$redeems  = mock_redeems();
$members  = mock_members();
$rewards  = mock_rewards();

$decision = field_choice('decision', 'การตัดสินใจ', $errors, ['approve', 'reject']);

$id = input_string('id');
if (!isset($redeems[$id])) {
    $errors['id'] = 'ไม่พบคำขอแลกรางวัล';
} elseif ($redeems[$id]['status'] !== 'รออนุมัติ') {
    $errors['id'] = 'คำขอนี้ดำเนินการไปแล้ว';
}

$reason = '';
if ($decision === 'reject') {
    $reason = field_string('reason', 'เหตุผล', $errors, ['required' => true, 'min' => 3, 'max' => 200]);
}

finish_if_invalid($errors);

$r = $redeems[$id];
$rows = [
    ['สมาชิก', $members[$r['member']]['name']],
    ['ของรางวัล', $rewards[$r['reward']]['name']],
    ['การตัดสินใจ', $decision === 'approve' ? 'อนุมัติ' : 'ไม่อนุมัติ'],
];
if ($decision === 'reject') {
    $rows[] = ['เหตุผล', $reason];
}
respond_ok($decision === 'approve' ? 'อนุมัติการแลกรางวัล' : 'ปฏิเสธการแลกรางวัล', $rows);
