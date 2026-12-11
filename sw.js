/* ทำให้ติดตั้งเว็บเป็นแอปได้ — ไม่เก็บแคชเนื้อหา เพื่อให้นักเรียนเห็นเนื้อหาล่าสุดเสมอ */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => { /* ปล่อยให้เบราว์เซอร์โหลดจากเว็บตามปกติ */ });
