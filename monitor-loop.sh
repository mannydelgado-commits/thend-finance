#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd $SCRIPT_DIR
LOG_FILE="$SCRIPT_DIR/memory/thend-monitor-$(date +%Y-%m-%d).log"
log() { echo "[$(date +%Y-%m-%d\ %H:%M:%S)] $1" | tee -a "$LOG_FILE"; }
log "=== Starting 5-hour checkpoint ==="
log 'Dashboard check...'
curl -s http://localhost:3000 > /dev/null 2>&1 && log 'Dashboard: RUNNING' || log 'Dashboard: NOT RUNNING'
log "=== Checkpoint complete ==="
