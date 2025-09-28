#!/bin/bash
# Kiểm tra xem node có được cài đặt không
if ! command -v node &> /dev/null
then
    echo "Node.js không được cài đặt. Vui lòng cài đặt Node.js trước."
    exit 1
fi

# Di chuyển đến thư mục chứa server.js
cd "$(dirname "$0")"

# Mở terminal và chạy node server.js
if command -v gnome-terminal &> /dev/null
then
    gnome-terminal -- bash -c "node server.js; exec bash"
elif command -v xterm &> /dev/null
then
    xterm -hold -e "node server.js"
else
    echo "Không tìm thấy gnome-terminal hoặc xterm. Vui lòng cài đặt một trong hai."
    exit 1
fi