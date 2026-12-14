<?php
/**
 * swap-response.php — ตอบรับ/ปฏิเสธคำขอสลับเวร (M06)
 *
 * decision = accept  → ไม่ต้องมีเหตุผล
 * decision = reject  → ต้องมีเหตุผล 3–200 ตัวอักษร
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

$errors   = [];
$swaps    = mock_swaps();
$members  = mock_members();

$decision = field_choice('decision', 'การตัดสินใจ', $errors, ['accept', 'reject']);

$id = input_string('id');
if (!isset($swaps[$id])) {
    $errors['id'] = 'ไม่พบคำขอสลับเวร';
} elseif ($swaps[$id]['to'] !== ME) {
    $errors['id'] = 'คุณไม่ใช่ผู้รับคำขอนี้';          // คนอื่นตอบคำขอแทนไม่ได้
} elseif ($swaps[$id]['status'] !== 'รอการตอบรับ') {
    $errors['id'] = 'คำขอนี้ตอบแล้วหรือสิ้นสุดแล้ว';
}

$reason = '';
if ($decision === 'reject') {
    $reason = field_string('reason', 'เหตุผล', $errors, ['required' => true, 'min' => 3, 'max' => 200]);
}

finish_if_invalid($errors);

$from = $members[$swaps[$id]['from']]['name'];
if ($decision === 'accept') {
    respond_ok('ยืนยันการสลับเวร', [['คำขอจาก', $from], ['การตัดสินใจ', 'ยืนยันสลับเวร']]);
}
respond_ok('ปฏิเสธคำขอ', [['คำขอจาก', $from], ['การตัดสินใจ', 'ปฏิเสธ'], ['เหตุผล', $reason]]);
