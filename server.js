import http from 'http';
import express from 'express';
import os from 'os';
import { handler } from './build/handler.js';
import injectSocketIO from './socket-handler.js';
import open from 'open'; // Thêm module open

const app = express();

// Hàm lấy địa chỉ IP nội bộ
function getLocalIP() {
  const networkInterfaces = os.networkInterfaces();
  let localIP = null;
  for (const interfaceName of Object.keys(networkInterfaces)) {
    const interfaces = networkInterfaces[interfaceName];
    for (const iface of interfaces) {
      if (iface.family === 'IPv4' && !iface.internal) {
        localIP = iface.address;
        break;
      }
    }
    if (localIP) break;
  }
  return localIP || 'localhost'; // Trả về localhost nếu không tìm thấy IP
}

// API endpoint để trả về địa chỉ IP
app.get('/api/ip', (req, res) => {
  const ip = getLocalIP();
  res.json({ localIP: ip });
});

// Tạo HTTP server
const server = http.createServer(app);

// Gắn Socket.IO lên server HTTP
injectSocketIO(server);

// Cho SvelteKit xử lý mọi route & asset
app.use(handler);

// Chạy server
const port = process.env.PORT || 1805;
server.listen(port, () => {
  const ip = getLocalIP();
  const url = `http://${ip}:${port}`;
  
  console.log(`>>> Web Xịn Xò Con Bò of TeyyPro đang chạy tại link <<<`);
  console.log(`>> http://localhost:1805 <<`)
  console.log(`> Lưu ý: Chỉ đóng tab này khi đã dùng xong và thoát web.`)
  
  // Tự động mở trình duyệt
  open(url).catch(err => {
    console.error('Không thể mở trình duyệt:', err);
  });
});