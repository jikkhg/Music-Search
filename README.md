# Music Search รวมทุกที่

เว็บสำหรับค้นหาเพลงจาก YouTube Music จริง พร้อมเนื้อเพลงจาก Lyrica และเปิดผลค้นหาต่อใน Spotify/Apple Music

## วิธีเปิด

ติดตั้ง Python 3.10+ แล้วเปิด PowerShell ในโฟลเดอร์นี้:

```powershell
py -m pip install -r requirements.txt
    py server.py
```

จากนั้นเปิด http://127.0.0.1:5000

## เปิดระบบเนื้อเพลง Lyrica

Lyrica อยู่ในโฟลเดอร์ `lyrica` และทำงานเป็น API แยกที่พอร์ต 9999 ให้เปิด PowerShell อีกหน้าต่างหนึ่ง:

```powershell
cd C:\Users\User\Desktop\ww
python -m pip install -r lyrica\requirements.txt
python lyrica\run.py
```

จากนั้นเปิด `server.py` ตามคำสั่งด้านบนในหน้าต่างแรก เมื่อเล่นเพลงแล้วกดปุ่ม `เนื้อเพลง` ระบบจะแสดงเนื้อเพลงแบบเลื่อนตามเวลาเพลง และถ้า Lyrica คืนค่า word-level จะไฮไลต์คำที่กำลังร้องพร้อมเลื่อนบรรทัดให้อัตโนมัติ หากไม่ได้เปิด Lyrica ระบบค้นหาเพลงยังใช้งานได้ แต่เนื้อเพลงจะเชื่อมต่อไม่ได้

## ขอบเขตของเวอร์ชันนี้

- ค้นหาเพลงจาก YouTube Music ผ่าน `ytmusicapi`
- แสดงชื่อเพลง ศิลปิน อัลบั้ม และรูปปก
- เปิดเพลงบน YouTube Music
- เปิดผลค้นหาต่อใน Spotify และ Apple Music
- แสดงเนื้อเพลงธรรมดา, แบบมี timestamp และไฮไลต์คำต่อคำผ่าน Lyrica

หมายเหตุ: `ytmusicapi` เป็น API แบบไม่เป็นทางการและใช้ cookie/คำขอของ YouTube Music จึงอาจเปลี่ยนแปลงหรือใช้งานไม่ได้เมื่อบริการเปลี่ยนระบบ ไม่ควรใช้เพื่อดาวน์โหลดหรือแจกไฟล์เพลง
