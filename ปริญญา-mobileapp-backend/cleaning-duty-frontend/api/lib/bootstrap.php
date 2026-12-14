<?php
/**
 * api/lib/bootstrap.php — ตัวช่วยกลางที่ "ทุก handler" ใช้ร่วมกัน
 *
 * ไฟล์นี้ทำ 4 อย่าง:
 *   1) ตั้งค่าพื้นฐานของ PHP (เขตเวลา, ซ่อน error, header ของ JSON)
 *   2) อ่านค่าจาก $_POST อย่างปลอดภัย (input_string, input_list)
 *   3) ตรวจข้อมูลทีละช่อง (field_string, field_int, field_choice, field_date)
 *   4) ตอบกลับเป็น JSON (respond_ok / respond_invalid)
 *
 * หลักการสำคัญ: ข้อมูลทุกอย่างที่มาจากผู้ใช้ "ไม่น่าเชื่อถือ" จนกว่าจะผ่านการตรวจที่ฝั่ง Server
 * (JavaScript ฝั่งเบราว์เซอร์ตรวจให้ผู้ใช้สะดวก แต่คนที่ตั้งใจโจมตีข้ามมันได้เสมอ)
 */
declare(strict_types=1);

// ป้องกันการเปิดไฟล์นี้ตรง ๆ ผ่านเบราว์เซอร์ (handler จะ define ค่านี้ก่อน require)
if (!defined('APP_ENTRY')) {
    http_response_code(403);
    exit('Forbidden');
}

date_default_timezone_set('Asia/Bangkok');
mb_internal_encoding('UTF-8');

// ไม่แสดง error ของ PHP ลงหน้าเว็บ: จะทำให้ JSON พังและเปิดเผยข้อมูลภายใน (เขียนลง error log แทน)
ini_set('display_errors', '0');
error_reporting(E_ALL);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

// ถ้าโค้ดพังโดยไม่คาดคิด ให้ตอบ JSON สั้น ๆ (ไม่บอกรายละเอียดภายในกับผู้ใช้)
set_exception_handler(function (Throwable $e): void {
    error_log('[form-handler] ' . $e->getMessage());
    json_out(500, ['ok' => false, 'message' => 'เซิร์ฟเวอร์ขัดข้อง กรุณาลองใหม่อีกครั้ง']);
});

/* ------------------------------------------------------------------ */
/* 1) ตอบกลับ                                                          */
/* ------------------------------------------------------------------ */

/** ส่ง JSON พร้อมรหัสสถานะ HTTP แล้วจบการทำงาน */
function json_out(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

/**
 * htmlspecialchars แบบย่อ — ใช้ทุกครั้งที่นำข้อความของผู้ใช้ไปใส่ใน HTML
 * แปลง < > & " ' ให้เป็นรหัส เพื่อไม่ให้ข้อความของผู้ใช้ถูกเบราว์เซอร์ตีความเป็นโค้ด (ป้องกัน XSS)
 */
function h(string $text): string
{
    return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * ตอบว่า "ข้อมูลผ่านการตรวจแล้ว" — สังเกตว่า saved เป็น false เสมอ
 * เพราะต้นแบบนี้ยังไม่มีฐานข้อมูล จึงห้ามบอกว่าบันทึกสำเร็จ
 *
 * @param string $what  สิ่งที่ผู้ใช้พยายามทำ เช่น "ส่งคำขอสลับเวร"
 * @param array  $rows  รายการ [ป้ายชื่อ, ค่า] ที่จะแสดงให้ผู้ใช้เห็น (ผ่าน h() ทุกค่า)
 * @param array  $data  ข้อมูลดิบที่ผ่านการตรวจแล้ว ให้ JavaScript ใช้ต่อ (เช่น role ตอน login)
 */
function respond_ok(string $what, array $rows, array $data = []): never
{
    $html = '<p class="small muted">ข้อมูลที่เซิร์ฟเวอร์ได้รับและตรวจแล้ว:</p><dl class="kv">';
    foreach ($rows as [$label, $value]) {
        $html .= '<dt>' . h((string)$label) . '</dt><dd>' . nl2br(h((string)$value)) . '</dd>';
    }
    $html .= '</dl>';

    json_out(200, [
        'ok'          => true,
        'saved'       => false,   // ยังไม่ได้บันทึกที่ไหน
        'what'        => $what,
        'message'     => "เซิร์ฟเวอร์ได้รับและตรวจข้อมูลแล้ว แต่ยังไม่ได้{$what}จริง (ยังไม่มีฐานข้อมูล)",
        'html'        => $html,
        'data'        => $data,
        'server_time' => date('Y-m-d H:i:s'),
    ]);
}

/** ตอบว่าข้อมูลไม่ผ่าน (HTTP 422) พร้อมข้อความผิดพลาดแยกตามชื่อช่อง */
function respond_invalid(array $errors): never
{
    json_out(422, [
        'ok'      => false,
        'errors'  => $errors,
        'message' => 'ข้อมูลไม่ผ่านการตรวจสอบที่เซิร์ฟเวอร์',
    ]);
}

/** เรียกหลังตรวจทุกช่องแล้ว: ถ้ามี error ให้ตอบ 422 ทันที */
function finish_if_invalid(array $errors): void
{
    if ($errors !== []) {
        respond_invalid($errors);
    }
}

/** handler ทุกตัวรับเฉพาะ POST */
function require_post(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        header('Allow: POST');
        json_out(405, ['ok' => false, 'message' => 'ต้องส่งข้อมูลด้วยวิธี POST เท่านั้น']);
    }
    // ถ้าข้อมูลใหญ่เกิน post_max_size PHP จะทิ้งข้อมูลทั้งหมดและ $_POST จะว่าง
    if ($_POST === [] && $_FILES === [] && (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
        json_out(413, ['ok' => false, 'message' => 'ข้อมูลที่ส่งมามีขนาดใหญ่เกินที่เซิร์ฟเวอร์รับได้']);
    }
}

/* ------------------------------------------------------------------ */
/* 2) อ่านค่าจาก $_POST                                                 */
/* ------------------------------------------------------------------ */

/** ทำความสะอาดข้อความ: ตัดอักขระควบคุม/null byte และตรวจว่าเป็น UTF-8 ที่ถูกต้อง */
function clean_text(string $value): string
{
    if (!mb_check_encoding($value, 'UTF-8')) {
        return '';
    }
    // เก็บ \t และ \n ไว้ ตัดอักขระควบคุมอื่น ๆ (รวม \0)
    $value = preg_replace('/[^\P{C}\t\n]/u', '', $value) ?? '';
    return str_replace("\r", '', $value);
}

/** อ่านค่าข้อความ 1 ช่อง ถ้าไม่มีหรือส่งมาเป็น array (เช่น name[]=x) จะได้ ''  */
function input_string(string $key, bool $trim = true): string
{
    $value = $_POST[$key] ?? '';
    if (!is_string($value)) {
        return '';
    }
    $value = clean_text($value);
    return $trim ? trim($value) : $value;
}

/** อ่านค่าหลายรายการ (checkbox) เช่น members[] — คืน array ของข้อความที่ไม่ซ้ำกัน */
function input_list(string $key): array
{
    $value = $_POST[$key] ?? [];
    if (!is_array($value)) {
        return [];
    }
    $out = [];
    foreach ($value as $item) {
        if (is_string($item)) {
            $out[] = trim(clean_text($item));
        }
    }
    return array_values(array_unique($out));
}

/* ------------------------------------------------------------------ */
/* 3) ตรวจทีละช่อง — ถ้าผิดจะเก็บข้อความไว้ใน $errors[ชื่อช่อง]            */
/* ------------------------------------------------------------------ */

/**
 * ช่องข้อความ
 * ตัวเลือก $o: required, min, max (นับเป็นตัวอักษร ไม่ใช่ไบต์), pattern, pattern_msg, trim
 */
function field_string(string $key, string $label, array &$errors, array $o = []): string
{
    $value = input_string($key, $o['trim'] ?? true);
    $length = mb_strlen($value);

    if (($o['required'] ?? false) && $value === '') {
        $errors[$key] = "กรุณากรอก{$label}";
        return '';
    }
    if ($value === '') {
        return '';
    }
    if (isset($o['min']) && $length < $o['min']) {
        $errors[$key] = "{$label}สั้นเกินไป (อย่างน้อย {$o['min']} ตัวอักษร)";
    } elseif (isset($o['max']) && $length > $o['max']) {
        $errors[$key] = "{$label}ยาวเกิน {$o['max']} ตัวอักษร";
    } elseif (isset($o['pattern']) && !preg_match($o['pattern'], $value)) {
        $errors[$key] = $o['pattern_msg'] ?? "{$label}รูปแบบไม่ถูกต้อง";
    }
    return $value;
}

/** ช่องเลือก (radio/select): ค่าต้องอยู่ในรายการ $allowed เท่านั้น */
function field_choice(string $key, string $label, array &$errors, array $allowed, bool $required = true): string
{
    $value = input_string($key);
    if ($value === '') {
        if ($required) {
            $errors[$key] = "กรุณาเลือก{$label}";
        }
        return '';
    }
    if (!in_array($value, $allowed, true)) {
        $errors[$key] = "{$label}ไม่ถูกต้อง";
        return '';
    }
    return $value;
}

/** ช่องจำนวนเต็ม — คืน null ถ้าไม่ผ่าน */
function field_int(string $key, string $label, array &$errors, int $min, int $max, bool $required = true): ?int
{
    $value = input_string($key);
    if ($value === '') {
        if ($required) {
            $errors[$key] = "กรุณากรอก{$label}";
        }
        return null;
    }
    if (!preg_match('/^-?\d{1,9}$/', $value) || (int)$value < $min || (int)$value > $max) {
        $errors[$key] = "{$label}ต้องเป็นเลขจำนวนเต็ม {$min}–{$max}";
        return null;
    }
    return (int)$value;
}

/** ช่องวันที่รูปแบบ YYYY-MM-DD (ตรวจว่าเป็นวันที่มีจริง เช่น ไม่รับ 2026-02-30) */
function field_date(string $key, string $label, array &$errors, bool $required = true): string
{
    $value = input_string($key);
    if ($value === '') {
        if ($required) {
            $errors[$key] = "กรุณาเลือก{$label}";
        }
        return '';
    }
    $dt = DateTime::createFromFormat('!Y-m-d', $value);
    if ($dt === false || $dt->format('Y-m-d') !== $value) {
        $errors[$key] = "{$label}ไม่ถูกต้อง";
        return '';
    }
    return $value;
}

/** กรองรายการ checkbox ให้เหลือเฉพาะค่าที่อนุญาต; คืน [รายการ, มีค่าที่ไม่อนุญาตหรือไม่] */
function filter_allowed(array $items, array $allowed): array
{
    $good = array_values(array_filter($items, fn($v) => in_array($v, $allowed, true)));
    return [$good, count($good) !== count($items)];
}

/* ------------------------------------------------------------------ */
/* 4) ตัวช่วยแสดงผล                                                     */
/* ------------------------------------------------------------------ */

/** วันที่แบบไทยย่อ เช่น 22 พ.ย. 2026 (ปี ค.ศ. เหมือนหน้าเว็บ) */
function thai_date(string $ymd): string
{
    $months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    $dt = new DateTime($ymd);
    return $dt->format('j') . ' ' . $months[(int)$dt->format('n') - 1] . ' ' . $dt->format('Y');
}

function format_bytes(int $bytes): string
{
    return $bytes >= 1048576 ? number_format($bytes / 1048576, 1) . ' MB' : max(1, (int)round($bytes / 1024)) . ' KB';
}
