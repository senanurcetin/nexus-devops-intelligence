#!/usr/bin/env bash
# Remove the NEXUSENA DevOps Intelligence systemd user service. Does not touch the repository or its build.
set -euo pipefail
UNIT="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user/nexusena-devops.service"
if command -v systemctl >/dev/null 2>&1; then
  systemctl --user disable --now nexusena-devops.service 2>/dev/null || true
fi
rm -f "$UNIT"
if command -v systemctl >/dev/null 2>&1; then
  systemctl --user daemon-reload
  systemctl --user reset-failed nexusena-devops.service 2>/dev/null || true
fi
echo "removed: $UNIT"
