<?php
/**
 * swap-request.php — รับฟอร์ม "ขอสลับเวร" (M05)
 *
 * ตรวจ: เวรของฉันต้องมีจริง เป็นของฉัน และยังสลับได้, เวรปลายทางต้องเป็นของสมาชิกอื่นที่ยังใช้งาน
 *       และยังไม่ถึงกำหนด, หมายเหตุไม่เกิน 200 ตัวอักษร
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

$errors  = [];
$duties  = mock_duties();
$members = mock_members();

// เวรของฉัน (ฟอร์มส่งรหัสเวรมาในช่อง hidden — Server ต้องตรวจเองว่าเป็นของผู้ใช้จริง)
$myId = input_string('duty');
if (!isset($duties[$myId]) || $duties[$myId]['member'] !== ME) {
    $errors['duty'] = 'ไม่พบเวรของคุณ';
} elseif (!can_swap($duties[$myId])) {
    $errors['duty'] = 'เวรนี้ไม่สามารถขอสลับได้ (สถานะ: ' . $duties[$myId]['status'] . ')';
}

// เวรปลายทาง
$targetId = input_string('target');
if ($targetId === '') {
    $errors['target'] = 'กรุณาเลือกสมาชิกและเวรที่ต้องการสลับ';
} elseif (!isset($duties[$targetId])) {
    $errors['target'] = 'ไม่พบเวรที่เลือก';
} else {
    $t = $duties[$targetId];
    $owner = $members[$t['member']];
    if ($t['member'] === ME || $owner['status'] !== 'ใช้งาน' || $owner['role'] !== 'Member' || $t['status'] !== 'กำลังจะถึง') {
        $errors['target'] = 'เวรที่เลือกไม่เปิดให้สลับ';
    }
}

$note = field_string('note', 'หมายเหตุ', $errors, ['max' => 200]);

finish_if_invalid($errors);

respond_ok('ส่งคำขอสลับเวร', [
    ['เวรของคุณ', duty_line($duties[$myId])],
    ['สลับกับ', $members[$duties[$targetId]['member']]['name']],
    ['เวรที่จะได้รับ', duty_line($duties[$targetId])],
    ['หมายเหตุ', $note !== '' ? $note : '–'],
]);
