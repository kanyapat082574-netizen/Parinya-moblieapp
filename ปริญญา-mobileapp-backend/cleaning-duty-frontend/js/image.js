/* image.js — ตรวจไฟล์ภาพ + บีบอัดภาพฝั่ง Browser ก่อน "ส่ง" (ตาม FR-18 / NFR-04)
   การบีบอัดทำงานจริงด้วย Canvas แต่ "ไม่มีการอัปโหลด" เพราะยังไม่มี Backend */
(function () {
  'use strict';
  var App = window.App;

  // ค่านโยบายภาพ (Design ข้อ 7.3 ระบุว่ายังต้องตกลง — ตัวเลขนี้เป็นค่าตั้งต้นของต้นแบบ แก้ที่นี่ที่เดียว)
  App.IMAGE_POLICY = {
    types: ['image/jpeg', 'image/png', 'image/webp'],
    maxOriginalBytes: 15 * 1024 * 1024,
    maxPerGroup: 3,
    maxSide: 1280,
    quality: 0.72
  };

  /* คืน Promise<{blob, url, width, height, originalBytes, bytes}> หรือ reject(Error ข้อความไทย) */
  App.compressImage = function (file) {
    var P = App.IMAGE_POLICY;
    return new Promise(function (resolve, reject) {
      if (P.types.indexOf(file.type) < 0) { reject(new Error('ไม่รองรับไฟล์ชนิดนี้ (รองรับ JPG, PNG, WebP)')); return; }
      if (file.size > P.maxOriginalBytes) { reject(new Error('ไฟล์ใหญ่เกิน ' + App.fmtBytes(P.maxOriginalBytes))); return; }
      var srcUrl = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, P.maxSide / Math.max(img.width, img.height));
        var w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);   // PNG โปร่งใส → พื้นขาว
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(srcUrl);
        c.toBlob(function (blob) {
          if (!blob) { reject(new Error('บีบอัดภาพไม่สำเร็จ ลองเลือกภาพใหม่')); return; }
          // ถ้าบีบแล้วใหญ่กว่าเดิม (ภาพเล็กอยู่แล้ว) ให้ถือว่าใช้ขนาดที่เล็กกว่า
          resolve({ blob: blob, url: URL.createObjectURL(blob), width: w, height: h, originalBytes: file.size, bytes: Math.min(blob.size, file.size) });
        }, 'image/jpeg', P.quality);
      };
      img.onerror = function () { URL.revokeObjectURL(srcUrl); reject(new Error('เปิดไฟล์ภาพไม่ได้ ไฟล์อาจเสียหาย')); };
      img.src = srcUrl;
    });
  };
})();
