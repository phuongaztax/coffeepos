#!/bin/sh
# Lệnh duy nhất mà khóa deploy của GitHub Actions được chạy (authorized_keys: restrict,command="...").
#   docker save coffeepos-web:<tag> | gzip | ssh root@VPS "deploy <môi trường>"  → nạp, migrate, chạy, kiểm tra health, hỏng thì quay lại
#   ssh root@VPS "rollback <môi trường>"    → quay về bản trước
#   ssh root@VPS "status <môi trường>"
# Môi trường: production (mặc định, cổng 8088) | staging (cổng 8089). REQ-012.
set -eu
# shellcheck disable=SC2086
set -- ${SSH_ORIGINAL_COMMAND:-${*:-deploy}}
ACTION="$1"; TARGET="${2:-production}"
IMG=coffeepos-web
case "$TARGET" in
  production) DIR=/opt/coffeepos-web;     PORT=8088; TAG=latest;  PREV=previous ;;
  staging)    DIR=/opt/coffeepos-staging; PORT=8089; TAG=staging; PREV=staging-previous ;;
  *) echo "Môi trường không hỗ trợ: $TARGET (production | staging)"; exit 2 ;;
esac
cd "$DIR"

health() {
  i=0
  while [ "$i" -lt 30 ]; do
    curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1 && return 0
    i=$((i + 1)); sleep 2
  done
  curl -sS "http://127.0.0.1:$PORT/api/health" || true; echo
  return 1
}
id_of() { docker image inspect -f '{{.Id}}' "$1" 2>/dev/null || true; }

case "$ACTION" in
  rollback)
    cur=$(id_of "$IMG:$TAG"); prev=$(id_of "$IMG:$PREV")
    [ -n "$prev" ] || { echo "Không có bản trước để quay lại"; exit 1; }
    docker tag "$prev" "$IMG:$TAG"
    docker tag "$cur" "$IMG:$PREV"
    docker compose up -d
    health && echo "ROLLBACK OK ($TARGET)" || { echo "ROLLBACK xong nhưng health check hỏng"; exit 1; }
    ;;
  deploy)
    old_prev=$(id_of "$IMG:$PREV"); cur=$(id_of "$IMG:$TAG")
    [ -n "$cur" ] && docker tag "$cur" "$IMG:$PREV"
    loaded=$(gunzip | docker load)
    echo "$loaded"
    # Chặn nhầm môi trường: image gửi lên phải đúng tag của môi trường này
    echo "$loaded" | grep -qx "Loaded image: $IMG:$TAG" || {
      echo "Image gửi lên không phải $IMG:$TAG → dừng"; [ -n "$cur" ] && docker tag "$cur" "$IMG:$TAG"; exit 1; }
    # Migration chạy bằng image MỚI, trước khi đổi bản; script tự từ chối nếu DB không phải EXPECTED_DB
    if ! docker compose run --rm --no-deps -T web node scripts/migrate.mjs migrations; then
      echo "Migration hỏng → giữ nguyên bản đang chạy"
      [ -n "$cur" ] && docker tag "$cur" "$IMG:$TAG"
      exit 1
    fi
    docker compose up -d
    if health; then
      echo "DEPLOY OK ($TARGET)"
      # chỉ xóa bản cũ hơn nữa của chính CoffeePOS
      [ -n "$old_prev" ] && [ "$old_prev" != "$cur" ] && docker rmi "$old_prev" >/dev/null 2>&1 || true
    else
      echo "Health check hỏng → tự quay về bản trước"
      [ -n "$cur" ] && docker tag "$cur" "$IMG:$TAG" && docker compose up -d
      exit 1
    fi
    ;;
  status)
    docker compose ps --format '{{.Name}} {{.Status}}'
    curl -fsS "http://127.0.0.1:$PORT/api/health"; echo
    ;;
  *) echo "Lệnh không hỗ trợ: $ACTION (deploy | rollback | status)"; exit 2 ;;
esac
