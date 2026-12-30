#!/usr/bin/env bash
# Old name of start-nexusena-devops.sh. Units installed before the NEXUSENA rename still start this path.
exec "$(dirname "${BASH_SOURCE[0]}")/start-nexusena-devops.sh" "$@"
