#!/bin/sh
# Sao lưu hằng ngày cho bản chạy như máy chủ: database trước, file sau. Giữ 30 ngày (lời hứa ở
# trang Dữ liệu cá nhân). Chạy trong container `sao-luu`; `sh sao-luu.sh mot-lan` để chạy một lần.
set -eu
DIR=${BACKUP_DIR:-/sao-luu}
FILES=${FILES_DIR:-/files}

backup() {
  day=$(date +%F)
  # Đã có bản của hôm nay thì thôi.
  [ -f "$DIR/$day/xong" ] && return 0
  tmp="$DIR/.dang-lam"
  rm -rf "$tmp"
  mkdir -p "$tmp"
  pg_dump -Fc -f "$tmp/db.dump"
  # Bỏ thư mục sgk: sách giáo khoa nặng vài GB, tải lại được từ NXB Giáo dục.
  tar -czf "$tmp/files.tar.gz" --exclude=./sgk -C "$FILES" .
  touch "$tmp/xong"
  rm -rf "${DIR:?}/$day"
  mv "$tmp" "$DIR/$day"
  echo "Đã sao lưu $day"
}

prune() {
  limit=$(date -d "30 days ago" +%F)
  for one in "$DIR"/20[0-9][0-9]-[0-1][0-9]-[0-3][0-9]*; do
    [ -d "$one" ] || continue
    name=$(basename "$one" | cut -c1-10)
    if [ "$(printf '%s\n%s\n' "$name" "$limit" | sort | head -n1)" = "$name" ] && [ "$name" != "$limit" ]; then
      rm -rf "$one"
      echo "Đã xóa bản cũ $(basename "$one")"
    fi
  done
}

if [ "${1:-}" = "mot-lan" ]; then
  backup
  prune
  exit 0
fi
while true; do
  # Hỏng thì giờ sau làm lại, không dừng container.
  (backup) || echo "SAO LƯU HỎNG" >&2
  prune || echo "XÓA BẢN CŨ HỎNG" >&2
  sleep 3600
done
