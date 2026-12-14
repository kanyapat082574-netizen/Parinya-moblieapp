<?php
/**
 * login.php — รับฟอร์มเข้าสู่ระบบ (M01)
 *
 * สิ่งที่ทำ : ตรวจรูปแบบ ชื่อผู้ใช้/อีเมล, รหัสผ่าน, บทบาท
 * สิ่งที่ "ไม่ทำ": ไม่ตรวจว่ารหัสผ่านถูกต้องจริง (ยังไม่มีฐานข้อมูลผู้ใช้) และไม่สร้าง session
 *              ไม่แสดงรหัสผ่านกลับไปให้ผู้ใช้เห็น และไม่เก็บรหัสผ่านที่ไหนเลย
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

$errors = [];

$username = field_string('username', 'ชื่อผู้ใช้หรืออีเมล', $errors, [
    'required'    => true,
    // ชื่อผู้ใช้ 4–30 ตัว (a-z 0-9 . _ -) หรือรูปแบบอีเมล
    'pattern'     => '/^([A-Za-z0-9._-]{4,30}|[^\s@]+@[^\s@]+\.[^\s@]+)$/D',
    'pattern_msg' => 'ชื่อผู้ใช้ต้องมี 4–30 ตัว (a-z, 0-9, . _ -) หรือเป็นอีเมลที่ถูกต้อง',
]);

// รหัสผ่านห้าม trim (ช่องว่างอาจเป็นส่วนหนึ่งของรหัสผ่าน) และจำกัดไม่เกิน 72 ตัว (ขีดจำกัดของ bcrypt)
field_string('password', 'รหัสผ่าน', $errors, ['required' => true, 'min' => 8, 'max' => 72, 'trim' => false]);

$role = field_choice('role', 'บทบาท', $errors, ['member', 'admin']);

finish_if_invalid($errors);

respond_ok('เข้าสู่ระบบ', [
    ['ชื่อผู้ใช้', $username],
    ['บทบาทที่เลือก', $role === 'admin' ? 'ผู้ดูแลระบบ (Admin)' : 'สมาชิก (Member)'],
    ['รหัสผ่าน', 'รับแล้ว (ไม่แสดงและยังไม่ได้ตรวจสอบกับฐานข้อมูล)'],
], ['role' => $role]);
