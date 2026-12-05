#!/bin/sh
# Lệnh duy nhất mà khóa deploy của GitHub Actions được chạy (authorized_keys: restrict,command="...").
#   docker save coffeepos-web:latest | gzip | ssh root@VPS deploy   → nạp bản mới, kiểm tra health, hỏng thì tự quay lại
#   ssh root@VPS rollback   (hoặc trên VPS: ./deploy.sh rollback)   → quay về bản trước
set -eu
cd /opt/coffeepos-web
ACTION="${SSH_ORIGINAL_COMMAND:-${1:-deploy}}"

health() {
  i=0
  while [ "$i" -lt 30 ]; do
    curl -fsS http://127.0.0.1:8088/api/health >/dev/null 2>&1 && return 0
    i=$((i + 1)); sleep 2
  done
  return 1
}
id_of() { docker image inspect -f '{{.Id}}' "$1" 2>/dev/null || true; }

case "$ACTION" in
  rollback)
    cur=$(id_of coffeepos-web:latest); prev=$(id_of coffeepos-web:previous)
    [ -n "$prev" ] || { echo "Không có bản trước để quay lại"; exit 1; }
    docker tag "$prev" coffeepos-web:latest
    docker tag "$cur" coffeepos-web:previous
    docker compose up -d
    health && echo "ROLLBACK OK" || { echo "ROLLBACK xong nhưng health check hỏng"; exit 1; }
    ;;
  deploy)
    old_prev=$(id_of coffeepos-web:previous); cur=$(id_of coffeepos-web:latest)
    [ -n "$cur" ] && docker tag "$cur" coffeepos-web:previous
    gunzip | docker load
    docker compose up -d
    if health; then
      echo "DEPLOY OK"
      # chỉ xóa bản cũ hơn nữa của chính CoffeePOS
      [ -n "$old_prev" ] && [ "$old_prev" != "$cur" ] && docker rmi "$old_prev" >/dev/null 2>&1 || true
    else
      echo "Health check hỏng → tự quay về bản trước"
      [ -n "$cur" ] && docker tag "$cur" coffeepos-web:latest && docker compose up -d
      exit 1
    fi
    ;;
  status)
    docker ps --filter name=coffeepos-web --format '{{.Names}} {{.Status}}'
    curl -fsS http://127.0.0.1:8088/api/health; echo
    ;;
  *) echo "Lệnh không hỗ trợ: $ACTION (deploy | rollback | status)"; exit 2 ;;
esac
