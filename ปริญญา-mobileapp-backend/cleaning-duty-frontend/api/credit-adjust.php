<?php
/**
 * credit-adjust.php — ผู้ดูแลเพิ่ม/ลดเครดิตสมาชิก (A06)
 * ตรวจ: สมาชิกมีจริง, ประเภท add|sub, จำนวน 1–500, เหตุผลบังคับ, การหักห้ามทำให้ยอดติดลบ
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

$errors  = [];
$members = mock_members();

$mid = input_string('member');
if (!isset($members[$mid]) || $members[$mid]['role'] !== 'Member') {
    $errors['member'] = 'กรุณาเลือกสมาชิก';
}
$type   = field_choice('type', 'ประเภท', $errors, ['add', 'sub']);
$amount = field_int('amount', 'จำนวนเครดิต', $errors, 1, 500);
$reason = field_string('reason', 'เหตุผล', $errors, ['required' => true, 'min' => 5, 'max' => 300]);

$balance = isset($errors['member']) ? 0 : mock_balance($mid);
if ($type === 'sub' && $amount !== null && !isset($errors['member']) && $amount > $balance) {
    $errors['amount'] = "หักเกินยอดคงเหลือ (คงเหลือ {$balance} แต้ม)";
}

finish_if_invalid($errors);

$after = $type === 'add' ? $balance + $amount : $balance - $amount;
respond_ok('ปรับเครดิต', [
    ['สมาชิก', $members[$mid]['name']],
    ['รายการ', ($type === 'add' ? 'เพิ่ม ' : 'หัก ') . $amount . ' แต้ม'],
    ['ยอดก่อน → หลัง (คำนวณที่เซิร์ฟเวอร์)', $balance . ' → ' . $after],
    ['เหตุผล', $reason],
]);
