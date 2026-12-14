<?php
/**
 * evidence.php — รับหลักฐานการทำเวร: เวลา Check-in + รูปภาพ (M07)  ← ฟอร์มเดียวที่มี "ไฟล์"
 *
 * การอัปโหลดไฟล์ใน PHP: ไฟล์ที่ส่งมาจะถูกเก็บเป็นไฟล์ชั่วคราว (path อยู่ใน $_FILES[...]['tmp_name'])
 * แล้ว PHP "ลบทิ้งอัตโนมัติ" เมื่อสคริปต์จบ — ต้นแบบนี้ "ไม่เรียก move_uploaded_file()" จึงไม่มีไฟล์ใดถูกเก็บไว้จริง
 *
 * ตรวจที่ Server (ห้ามเชื่อชนิดไฟล์/ขนาดที่ browser บอก):
 *   - ต้องอัปโหลดผ่าน HTTP จริง (is_uploaded_file) และไม่มี error code
 *   - ขนาดไม่เกิน 2 MB ต่อไฟล์ (หน้าเว็บบีบอัดมาก่อนแล้ว)
 *   - เป็น "ภาพจริง" ชนิด JPG/PNG/WebP — ดูจากเนื้อไฟล์ด้วย getimagesize() ไม่ใช่จากนามสกุลหรือชื่อไฟล์
 *   - จำนวนไม่เกิน 3 รูปต่อหมวด และหมวด "หลังทำ" ต้องมีอย่างน้อย 1 รูป
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_FILES_PER_GROUP = 3;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

/** แปลงโครงสร้างแปลก ๆ ของ $_FILES (หลายไฟล์) ให้เป็นรายการไฟล์ธรรมดา */
function uploaded_files(string $key): array
{
    if (!isset($_FILES[$key]) || !is_array($_FILES[$key]['name'])) {
        return [];
    }
    $f = $_FILES[$key];
    $list = [];
    foreach ($f['name'] as $i => $name) {
        if ($f['error'][$i] === UPLOAD_ERR_NO_FILE) {
            continue;
        }
        $list[] = ['name' => (string)$name, 'tmp' => (string)$f['tmp_name'][$i], 'size' => (int)$f['size'][$i], 'error' => (int)$f['error'][$i]];
    }
    return $list;
}

/** ตรวจ 1 ไฟล์: คืน [ข้อความผิดพลาดหรือ null, mime] */
function check_image(array $file): array
{
    if ($file['error'] !== UPLOAD_ERR_OK) {
        $why = in_array($file['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) ? 'ไฟล์ใหญ่เกินที่เซิร์ฟเวอร์อนุญาต' : 'อัปโหลดไม่สมบูรณ์';
        return [$why, ''];
    }
    if (!is_uploaded_file($file['tmp'])) {
        return ['ไฟล์ไม่ได้มาจากการอัปโหลดที่ถูกต้อง', ''];
    }
    if ($file['size'] > MAX_FILE_BYTES) {
        return ['ไฟล์ใหญ่เกิน ' . format_bytes(MAX_FILE_BYTES), ''];
    }
    $info = @getimagesize($file['tmp']);          // false ถ้าไม่ใช่ภาพ
    if ($info === false || !in_array($info['mime'], ALLOWED_MIME, true)) {
        return ['ไม่ใช่ไฟล์ภาพที่รองรับ (JPG, PNG, WebP)', ''];
    }
    return [null, $info['mime']];
}

$errors = [];
$duties = mock_duties();

$dutyId = input_string('duty');
if (!isset($duties[$dutyId]) || $duties[$dutyId]['member'] !== ME) {
    $errors['duty'] = 'ไม่พบเวรของคุณ';
} elseif (!can_checkin($duties[$dutyId])) {
    $errors['duty'] = 'เวรนี้ยังไม่อยู่ในช่วงที่ส่งหลักฐานได้ (สถานะ: ' . $duties[$dutyId]['status'] . ')';
}

$time = field_string('checkin_time', 'เวลา Check-in', $errors, [
    'required' => true, 'pattern' => '/^([01]\d|2[0-3]):[0-5]\d$/D', 'pattern_msg' => 'เวลา Check-in ต้องอยู่ในรูปแบบ HH:MM',
]);

$summary = [];   // รายการไฟล์ที่ผ่านการตรวจ ไว้แสดงผล
foreach (['before' => 'ภาพก่อนทำ', 'after' => 'ภาพหลังทำ/ขณะทำ'] as $group => $label) {
    $files = uploaded_files($group);
    if ($group === 'after' && count($files) === 0) {
        $errors[$group] = 'กรุณาแนบ' . $label . 'อย่างน้อย 1 รูป';
        continue;
    }
    if (count($files) > MAX_FILES_PER_GROUP) {
        $errors[$group] = $label . 'แนบได้สูงสุด ' . MAX_FILES_PER_GROUP . ' รูป';
        continue;
    }
    $problems = [];
    foreach ($files as $file) {
        [$problem, $mime] = check_image($file);
        $name = mb_substr(basename(str_replace('\\', '/', $file['name'])), 0, 60);   // ตัด path และจำกัดความยาวชื่อ
        if ($problem !== null) {
            $problems[] = "{$name}: {$problem}";
        } else {
            $summary[$group][] = "{$name} ({$mime}, " . format_bytes($file['size']) . ')';
        }
    }
    if ($problems !== []) {
        $errors[$group] = implode(' | ', $problems);
    }
}

finish_if_invalid($errors);

respond_ok('ส่งหลักฐาน', [
    ['เวร', duty_line($duties[$dutyId])],
    ['เวลา Check-in (จากเครื่องผู้ใช้)', $time],
    ['เวลาที่เซิร์ฟเวอร์ได้รับ', date('H:i:s')],
    ['ภาพก่อนทำ', isset($summary['before']) ? implode("\n", $summary['before']) : 'ไม่มี'],
    ['ภาพหลังทำ/ขณะทำ', implode("\n", $summary['after'])],
    ['การจัดเก็บไฟล์', 'ไม่ได้เก็บ — ไฟล์ชั่วคราวถูกลบอัตโนมัติเมื่อสคริปต์จบ'],
]);
