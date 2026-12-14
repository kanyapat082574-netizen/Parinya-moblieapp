<?php
/**
 * member.php — เพิ่ม/แก้ไขสมาชิก (A02)
 * mode = add  → สร้างสมาชิกใหม่   |   mode = edit → ต้องส่ง id สมาชิกที่มีอยู่จริง
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

$errors  = [];
$members = mock_members();

$mode = field_choice('mode', 'โหมด', $errors, ['add', 'edit']);
$id   = input_string('id');
if ($mode === 'edit' && !isset($members[$id])) {
    $errors['id'] = 'ไม่พบสมาชิกที่ต้องการแก้ไข';
}

$name     = field_string('name', 'ชื่อ-นามสกุล', $errors, ['required' => true, 'min' => 2, 'max' => 60]);
$username = field_string('username', 'ชื่อผู้ใช้', $errors, [
    'required' => true, 'pattern' => '/^[A-Za-z0-9._-]{4,20}$/D', 'pattern_msg' => 'ชื่อผู้ใช้ต้องมี 4–20 ตัว (a-z, 0-9, . _ -)',
]);
$email    = field_string('email', 'อีเมล', $errors, [
    'max' => 100, 'pattern' => '/^[^\s@]+@[^\s@]+\.[^\s@]+$/D', 'pattern_msg' => 'รูปแบบอีเมลไม่ถูกต้อง',
]);
$role     = field_choice('role', 'บทบาท', $errors, ['Member', 'Admin']);
$status   = field_choice('status', 'สถานะ', $errors, ['ใช้งาน', 'ปิดใช้งาน']);

// ชื่อผู้ใช้ห้ามซ้ำกับคนอื่น (ไม่นับตัวเองตอนแก้ไข) — ตรวจเฉพาะเมื่อรูปแบบถูกต้องแล้ว
if ($username !== '' && !isset($errors['username'])) {
    foreach ($members as $memberId => $m) {
        if ($m['username'] === strtolower($username) && !($mode === 'edit' && $memberId === $id)) {
            $errors['username'] = 'ชื่อผู้ใช้นี้มีอยู่แล้ว';
        }
    }
}

finish_if_invalid($errors);

respond_ok($mode === 'edit' ? 'แก้ไขข้อมูลสมาชิก' : 'เพิ่มสมาชิก', [
    ['ชื่อ', $name], ['ชื่อผู้ใช้', $username], ['อีเมล', $email !== '' ? $email : '–'], ['บทบาท', $role], ['สถานะ', $status],
]);
