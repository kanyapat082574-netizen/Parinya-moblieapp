<?php
/**
 * api/lib/mockdata.php — ข้อมูลจำลองฝั่ง Server (แทนฐานข้อมูล)
 *
 * ทำไมต้องมีไฟล์นี้: Server ต้องตรวจ "กติกา" เองได้ เช่น เครดิตพอไหม, เวรนี้เป็นของคนนี้จริงไหม
 * ข้อมูลชุดนี้ตรงกับ js/data.js ของหน้าเว็บ (รหัส m1, d1, r1 ... เหมือนกัน)
 * ถ้าแก้ข้อมูลที่หนึ่ง ต้องแก้อีกที่ให้ตรงกัน — เมื่อมี MySQL ไฟล์นี้จะถูกแทนที่ด้วยคำสั่ง SELECT
 */
declare(strict_types=1);

if (!defined('APP_ENTRY')) {
    http_response_code(403);
    exit('Forbidden');
}

/** รหัสผู้ใช้ที่ "ล็อกอินอยู่" ในต้นแบบ (ยังไม่มีระบบ login จริง) */
const ME = 'm1';

/** วันที่เทียบกับวันนี้ เช่น day_offset(3) = อีก 3 วัน */
function day_offset(int $days): string
{
    return (new DateTimeImmutable('today'))->modify(($days >= 0 ? '+' : '') . $days . ' days')->format('Y-m-d');
}

function mock_members(): array
{
    return [
        'm1' => ['name' => 'สมชาย ใจดี', 'username' => 'somchai', 'role' => 'Member', 'status' => 'ใช้งาน'],
        'm2' => ['name' => 'สมศรี รักงาน', 'username' => 'somsri', 'role' => 'Member', 'status' => 'ใช้งาน'],
        'm3' => ['name' => 'วิชัย มั่นคง', 'username' => 'wichai', 'role' => 'Member', 'status' => 'ใช้งาน'],
        'm4' => ['name' => 'นภา สดใส', 'username' => 'napa', 'role' => 'Member', 'status' => 'ใช้งาน'],
        'm5' => ['name' => 'ประเสริฐ ทองดี', 'username' => 'prasert', 'role' => 'Member', 'status' => 'ปิดใช้งาน'],
        'a1' => ['name' => 'ผู้ดูแลระบบ (ตัวอย่าง)', 'username' => 'admin', 'role' => 'Admin', 'status' => 'ใช้งาน'],
    ];
}

function mock_zones(): array
{
    return [
        'z1' => ['name' => 'โซน A', 'status' => 'ใช้งาน', 'inSchedule' => true],
        'z2' => ['name' => 'โซน B', 'status' => 'ใช้งาน', 'inSchedule' => true],
        'z3' => ['name' => 'โซน C', 'status' => 'ใช้งาน', 'inSchedule' => false],
        'z4' => ['name' => 'โซน D', 'status' => 'ปิดใช้งาน', 'inSchedule' => false],
    ];
}

function mock_duties(): array
{
    return [
        'd1'  => ['date' => day_offset(0),  'start' => '09:00', 'end' => '10:00', 'zone' => 'z1', 'member' => 'm1', 'status' => 'รอทำเวร'],
        'd2'  => ['date' => day_offset(3),  'start' => '13:00', 'end' => '14:00', 'zone' => 'z2', 'member' => 'm1', 'status' => 'กำลังจะถึง'],
        'd3'  => ['date' => day_offset(8),  'start' => '09:00', 'end' => '10:00', 'zone' => 'z3', 'member' => 'm1', 'status' => 'กำลังจะถึง'],
        'd4'  => ['date' => day_offset(-1), 'start' => '09:00', 'end' => '10:00', 'zone' => 'z1', 'member' => 'm1', 'status' => 'รอตรวจ'],
        'd5'  => ['date' => day_offset(-3), 'start' => '13:00', 'end' => '14:00', 'zone' => 'z2', 'member' => 'm1', 'status' => 'ผ่าน'],
        'd6'  => ['date' => day_offset(-6), 'start' => '09:00', 'end' => '10:00', 'zone' => 'z3', 'member' => 'm1', 'status' => 'ขาดเวร'],
        'd7'  => ['date' => day_offset(-9), 'start' => '09:00', 'end' => '10:00', 'zone' => 'z1', 'member' => 'm1', 'status' => 'ไม่ผ่าน'],
        'd8'  => ['date' => day_offset(2),  'start' => '09:00', 'end' => '10:00', 'zone' => 'z2', 'member' => 'm2', 'status' => 'กำลังจะถึง'],
        'd9'  => ['date' => day_offset(4),  'start' => '13:00', 'end' => '14:00', 'zone' => 'z1', 'member' => 'm3', 'status' => 'กำลังจะถึง'],
        'd10' => ['date' => day_offset(5),  'start' => '09:00', 'end' => '10:00', 'zone' => 'z3', 'member' => 'm4', 'status' => 'กำลังจะถึง'],
        'd11' => ['date' => day_offset(6),  'start' => '13:00', 'end' => '14:00', 'zone' => 'z1', 'member' => 'm2', 'status' => 'กำลังจะถึง'],
    ];
}

function mock_swaps(): array
{
    return [
        's1' => ['from' => 'm2', 'to' => 'm1', 'status' => 'รอการตอบรับ'],
        's2' => ['from' => 'm1', 'to' => 'm3', 'status' => 'รอการตอบรับ'],
        's3' => ['from' => 'm1', 'to' => 'm4', 'status' => 'ปฏิเสธ'],
        's4' => ['from' => 'm3', 'to' => 'm1', 'status' => 'หมดอายุ'],
    ];
}

function mock_rewards(): array
{
    return [
        'r1' => ['name' => 'ไม้กวาดเกรดพรีเมียม', 'cost' => 80, 'stock' => 5],
        'r2' => ['name' => 'ที่โกยผงคุณภาพสูง', 'cost' => 50, 'stock' => 8],
        'r3' => ['name' => 'ชุดผ้าไมโครไฟเบอร์', 'cost' => 30, 'stock' => 20],
        'r4' => ['name' => 'สิทธิ์เลือกวันเวรก่อน 1 ครั้ง', 'cost' => 100, 'stock' => 3],
        'r5' => ['name' => 'เครื่องดูดฝุ่นไร้สาย', 'cost' => 300, 'stock' => 0],
    ];
}

function mock_redeems(): array
{
    return [
        'x1' => ['member' => 'm2', 'reward' => 'r1', 'cost' => 80,  'status' => 'รออนุมัติ'],
        'x2' => ['member' => 'm3', 'reward' => 'r2', 'cost' => 50,  'status' => 'รออนุมัติ'],
        'x3' => ['member' => 'm4', 'reward' => 'r4', 'cost' => 100, 'status' => 'รออนุมัติ'],
        'x4' => ['member' => 'm1', 'reward' => 'r3', 'cost' => 30,  'status' => 'อนุมัติ'],
        'x5' => ['member' => 'm2', 'reward' => 'r2', 'cost' => 50,  'status' => 'ไม่อนุมัติ'],
    ];
}

function mock_evidence(): array
{
    return [
        'e1' => ['member' => 'm1', 'zone' => 'z1', 'status' => 'รอตรวจ'],
        'e2' => ['member' => 'm2', 'zone' => 'z2', 'status' => 'รอตรวจ'],
        'e3' => ['member' => 'm3', 'zone' => 'z3', 'status' => 'รอตรวจ'],
        'e4' => ['member' => 'm1', 'zone' => 'z2', 'status' => 'ผ่าน'],
        'e5' => ['member' => 'm1', 'zone' => 'z1', 'status' => 'ไม่ผ่าน'],
    ];
}

/** เครดิตคงเหลือของสมาชิก (ตัวเลขตัวอย่าง: m1 = 10 - 5 + 10 + 105 = 120) */
function mock_balance(string $memberId): int
{
    $balances = ['m1' => 120, 'm2' => 120, 'm3' => 95, 'm4' => 140, 'm5' => 10];
    return $balances[$memberId] ?? 0;
}

/* ---------- กติกาที่ใช้ซ้ำหลาย handler (ตรงกับ App.canCheckin / App.canSwap ใน data.js) ---------- */

function can_checkin(array $duty): bool
{
    return in_array($duty['status'], ['รอทำเวร', 'กำลังทำ'], true);
}

function can_swap(array $duty): bool
{
    return in_array($duty['status'], ['กำลังจะถึง', 'รอทำเวร'], true);
}

/** ข้อความสรุปเวร เช่น "22 พ.ย. 2026 · 09:00–10:00 · โซน A" */
function duty_line(array $duty): string
{
    $zones = mock_zones();
    return thai_date($duty['date']) . ' · ' . $duty['start'] . '–' . $duty['end'] . ' · ' . ($zones[$duty['zone']]['name'] ?? '?');
}
