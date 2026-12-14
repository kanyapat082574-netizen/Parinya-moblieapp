<?php
/**
 * review.php — ผู้ดูแลตรวจหลักฐานการทำเวร (A05)
 * result = ผ่าน → เหตุผลไม่บังคับ   |   result = ไม่ผ่าน → ต้องระบุเหตุผล 5–300 ตัวอักษร (ตรงกับหน้าเว็บ)
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

$errors   = [];
$evidence = mock_evidence();
$members  = mock_members();
$zones    = mock_zones();

$id = input_string('id');
if (!isset($evidence[$id])) {
    $errors['id'] = 'ไม่พบหลักฐานที่ต้องการตรวจ';
} elseif ($evidence[$id]['status'] !== 'รอตรวจ') {
    $errors['id'] = 'หลักฐานนี้ตรวจไปแล้ว';
}

$result = field_choice('result', 'ผลการตรวจ', $errors, ['ผ่าน', 'ไม่ผ่าน']);
$reasonRules = ['max' => 300];
if ($result === 'ไม่ผ่าน') {
    $reasonRules += ['required' => true, 'min' => 5];   // ไม่ผ่านต้องบอกเหตุผล
}
$reason = field_string('reason', 'เหตุผล', $errors, $reasonRules);

finish_if_invalid($errors);

$rows = [
    ['หลักฐานของ', $members[$evidence[$id]['member']]['name']],
    ['พื้นที่', $zones[$evidence[$id]['zone']]['name']],
    ['ผลการตรวจ', $result],
];
if ($reason !== '') {
    $rows[] = ['เหตุผล', $reason];
}
respond_ok('บันทึกผลตรวจ', $rows);
