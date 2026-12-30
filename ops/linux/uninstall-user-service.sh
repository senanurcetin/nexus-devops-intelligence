#!/usr/bin/env bash
# Remove the NEXUSENA DevOps Intelligence systemd user service. Does not touch the repository or its build.
set -euo pipefail
UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
# nexus-devops is the unit name that was used before the NEXUSENA rename.
for NAME in nexusena-devops nexus-devops; do
  UNIT="$UNIT_DIR/$NAME.service"
  if [ "$NAME" = nexus-devops ] && [ ! -f "$UNIT" ]; then continue; fi
  if command -v systemctl >/dev/null 2>&1; then
    systemctl --user disable --now "$NAME.service" 2>/dev/null || true
  fi
  rm -f "$UNIT"
  if command -v systemctl >/dev/null 2>&1; then
    systemctl --user daemon-reload
    systemctl --user reset-failed "$NAME.service" 2>/dev/null || true
  fi
  echo "removed: $UNIT"
done
