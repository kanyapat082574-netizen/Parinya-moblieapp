<?php
/**
 * report-filter.php — ตัวกรองรายงาน (A08)
 * ตรวจช่วงวันที่ (ไม่บังคับกรอก; ถ้ากรอกครบทั้งคู่ ต้องไม่ย้อนกลับและไม่เกิน 366 วัน) และพื้นที่ (all หรือรหัสพื้นที่ที่มีจริง)
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

$errors = [];
$zones  = mock_zones();

$from = field_date('from', 'วันที่เริ่ม', $errors, false);
$to   = field_date('to', 'วันที่สิ้นสุด', $errors, false);
if ($from !== '' && $to !== '') {
    $span = (int)(new DateTime($from))->diff(new DateTime($to))->format('%r%a');
    if ($span < 0) {
        $errors['to'] = 'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม';
    } elseif ($span > 366) {
        $errors['to'] = 'ช่วงวันที่ยาวเกิน 1 ปี';
    }
}
$zone = field_choice('zone', 'พื้นที่', $errors, array_merge(['all'], array_keys($zones)), false);
if ($zone === '') {
    $zone = 'all';
}

finish_if_invalid($errors);

respond_ok('กรองรายงาน', [
    ['ช่วงวันที่', ($from !== '' ? thai_date($from) : 'ไม่ระบุ') . ' – ' . ($to !== '' ? thai_date($to) : 'ไม่ระบุ')],
    ['พื้นที่', $zone === 'all' ? 'ทุกพื้นที่' : $zones[$zone]['name']],
]);
