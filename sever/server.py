import http.server
import socketserver
import os
import sys
import webbrowser
import threading
import time

PORT = 5173
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

# ตรวจสอบอัตโนมัติว่าวางอยู่ในโฟลเดอร์ย่อย (เช่น Poker_Academy\sever) หรือโฟลเดอร์หลัก
if os.path.exists(os.path.join(SCRIPT_DIR, "package.json")):
    PROJECT_ROOT = SCRIPT_DIR
else:
    PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))

DIST_DIR = os.path.join(PROJECT_ROOT, "dist")

if not os.path.exists(os.path.join(DIST_DIR, "index.html")):
    print(f"[ERROR] ไม่พบไฟล์ตัวเกมที่: {os.path.join(DIST_DIR, 'index.html')}")
    print("กรุณาดับเบิลคลิกไฟล์ Start_Poker.bat หรือ Rebuild_Game.bat เพื่อสร้างโฟลเดอร์ dist ก่อนครับ")
    sys.exit(1)


class PokerSPAHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIST_DIR, **kwargs)

    # บังคับ MIME Type สำหรับ Windows เพื่อไม่ให้เบราว์เซอร์บล็อกไฟล์ ES Module (.js)
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".wasm": "application/wasm",
    }

    def do_GET(self):
        requested_path = self.translate_path(self.path)
        if not os.path.exists(requested_path):
            self.path = "/index.html"
        return super().do_GET()

    def log_message(self, format, *args):
        # ปิด Log รกหน้าจอเพื่อให้ทำงานเงียบและเบาเครื่องที่สุด
        pass


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


def open_game_browser():
    time.sleep(0.6)
    webbrowser.open(f"http://localhost:{PORT}")


if __name__ == "__main__":
    print("====================================================")
    print("  Adaptive Poker Academy - Python Local Server")
    print(f"  Serving from: {DIST_DIR}")
    print(f"  URL: http://localhost:{PORT}")
    print("  (พับหน้าต่างนี้เก็บไว้ได้ กด Ctrl+C หรือกากบาทเมื่อเลิกเล่น)")
    print("====================================================")

    threading.Thread(target=open_game_browser, daemon=True).start()

    try:
        with ReusableTCPServer(("127.0.0.1", PORT), PokerSPAHandler) as httpd:
            httpd.serve_forever()
    except OSError:
        print(f"[แจ้งเตือน] พอร์ต {PORT} กำลังเปิดใช้งานอยู่แล้ว ระบบกำลังเปิดหน้าเว็บให้ครับ...")
        webbrowser.open(f"http://localhost:{PORT}")
    except KeyboardInterrupt:
        print("\nปิดเซิร์ฟเวอร์เรียบร้อยแล้วครับ")
