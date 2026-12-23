# IT Helpdesk Assistant

เว็บแชทบอทผู้ช่วยด้านไอทีและคอมพิวเตอร์เบื้องต้นตลอด 24 ชั่วโมง (IT Support) รองรับทั้งการใช้งานแบบ **ใส่ API Key เองบนหน้าเว็บ** และแบบ **ฝัง API Key ไว้บน Cloudflare Workers Secrets เพื่อใช้งานได้ทันทีอัตโนมัติ**

## คุณสมบัติหลัก
- **หน้าตาเรียบง่าย ใช้งานง่าย**: แสดงการ์ดคำถามที่พบบ่อย 6 หัวข้อ (Wi-Fi, ปรินเตอร์, ลืมรหัสผ่าน, คอมช้า/ค้าง, อีเมล, VPN) กดเริ่มถามได้ทันที
- **ใช้งานได้ 2 โหมด**:
  1. **โหมดอัตโนมัติผ่าน Cloudflare Workers** — ตั้งค่า Secret (`GEMINI_API_KEY` / `OPENAI_API_KEY` / `GROQ_API_KEY` / `OPENROUTER_API_KEY`) ไว้บน Cloudflare Dashboard ผู้ใช้เปิดเว็บแล้วแชทได้ทันทีโดยไม่ต้องกรอก Key เอง
  2. **โหมดใส่ API Key ส่วนตัว** — กดปุ่ม **ตั้งค่า API Key** มุมขวาบน รองรับ Google Gemini, OpenAI, Groq, OpenRouter และ Custom OpenAI-Compatible API (บันทึกใน `localStorage` ของเครื่องผู้ใช้)
- **โหมดมืด / สว่าง (Dark / Light Mode)**
- **รองรับการพิมพ์ด้วยเสียงภาษาไทย** (บนเบราว์เซอร์ที่รองรับ Web Speech API)
- **ปุ่มติดต่อฝ่าย IT** พร้อมปุ่มคัดลอกสรุปแชทเพื่อส่งให้เจ้าหน้าที่

## วิธี Deploy บน Cloudflare Workers (ให้มี API Key อัตโนมัติปลอดภัย 100%)
1. เข้า [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Import a repository**
2. เลือกรีโป `bestgodno-sudo/chatbotdi` แล้วกด **Deploy** (ไฟล์ `wrangler.jsonc` และ `src/worker.js` พร้อมใช้งานแล้ว)
3. หลัง Deploy เสร็จ เข้าไปที่ Worker → **Settings** → **Variables and Secrets** → กด **Add**
   - Type: **Secret**
   - Variable name: `GEMINI_API_KEY` *(หรือ `OPENAI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`)*
   - Value: วาง API Key ของคุณ แล้วกด **Deploy / Save**
4. เปิดลิงก์ `*.workers.dev` ของคุณ — หน้าเว็บจะขึ้นสถานะ **พร้อมใช้ (อัตโนมัติ)** และพิมพ์ถามได้ทันทีโดยไม่ต้องกรอก Key!
