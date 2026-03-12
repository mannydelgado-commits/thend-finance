#!/bin/bash
cd "$(dirname "$0")"
LOG_FILE="memory/thend-monitor-$(date +%Y-%m-%d).log"
log() { echo "[$(date)] $1" | tee -a "$LOG_FILE"; }
log "=== Starting checkpoint ==="
lsof -i:3000 >/dev/null 2>&1 && log "Thend: RUNNING" || (cd DASHBOARD && npm run dev >/tmp/thend.log 2>&1 &)
lsof -i:3002 >/dev/null 2>&1 && log "MC: RUNNING" || (cd /Users/openclawbot/.openclaw/workspace/mission-control && PORT=3002 pnpm dev >/tmp/mc.log 2>&1 &)
log "=== Done ==="
