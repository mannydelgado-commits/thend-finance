#!/bin/bash
cd "$(dirname "$0")"
LOG_FILE="memory/backup-$(date +%Y-%m-%d).log"
echo "[$(date)] Starting backup" >> $LOG_FILE
git add -A && git diff --staged --quiet || git commit -m "backup $(date)"
git push origin main 2>> $LOG_FILE || echo "No remote" >> $LOG_FILE
