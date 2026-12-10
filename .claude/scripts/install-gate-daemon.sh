#!/usr/bin/env bash
# Install / refresh the dark-window local CI gate as a systemd service inside WSL.
# Idempotent. Run from inside the WSL/Ubuntu-24.04 gate host as the `donovan` user
# (has NOPASSWD sudo). Copies the trusted runner+daemon to ~/gate, installs the unit,
# and enables it so it starts at WSL boot.
#
#   bash install-gate-daemon.sh [<source-scripts-dir>]
# default source: the gate repo checkout ($HOME/rede/.claude/scripts)
set -euo pipefail

SRC="${1:-$HOME/rede/.claude/scripts}"
DEST="$HOME/gate"
UNIT="/etc/systemd/system/gate-daemon.service"

echo "== installing gate scripts from $SRC -> $DEST =="
mkdir -p "$DEST"
# normalize line endings in case the source is on a Windows mount
sed 's/\r$//' "$SRC/gate-run.sh"    > "$DEST/gate-run.sh"
sed 's/\r$//' "$SRC/gate-daemon.sh" > "$DEST/gate-daemon.sh"
chmod +x "$DEST/gate-run.sh" "$DEST/gate-daemon.sh"

echo "== installing systemd unit -> $UNIT =="
sed 's/\r$//' "$SRC/gate-daemon.service" | sudo tee "$UNIT" >/dev/null
sudo systemctl daemon-reload
sudo systemctl enable gate-daemon.service
sudo systemctl restart gate-daemon.service

sleep 2
echo "== status =="
systemctl --no-pager --full status gate-daemon.service | head -12 || true
echo
echo "Done. Tail the gate log with:  tail -f ~/.local/state/local-gate/gate-daemon.log"
