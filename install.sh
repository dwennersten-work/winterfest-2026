#!/bin/bash
# Winterfest installer for a fresh Ubuntu droplet. Run as root:
#   curl -fsSL https://raw.githubusercontent.com/dwennersten-work/winterfest-2026/main/install.sh | bash
# Re-running it updates to the latest version.
# To test a branch instead of main, pipe into: BRANCH=<branch-name> bash
set -e
REPO=https://github.com/dwennersten-work/winterfest-2026.git
BRANCH=${BRANCH:-main}
DIR=/opt/winterfest

echo "== Installing packages (node, git, htop) =="
apt-get update -y
apt-get install -y curl git htop ca-certificates
if ! command -v node >/dev/null || [ "$(node -v | cut -c2- | cut -d. -f1)" -lt 18 ]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi

echo "== Getting the game ($BRANCH) =="
# Ignore file modes: this script makes admin.sh executable, and git would otherwise call that a local change and refuse to update it.
if [ -d "$DIR/.git" ]; then
  git -C "$DIR" config --replace-all core.fileMode false   # the clone below can leave two fileMode lines; plain "config" refuses those
  git -C "$DIR" fetch origin
  git -C "$DIR" checkout "$BRANCH"
  git -C "$DIR" pull --ff-only
else
  git clone -c core.fileMode=false --branch "$BRANCH" "$REPO" "$DIR"
fi
cd "$DIR" && npm ci --omit=dev   # exact versions from package-lock.json

echo "== Setting up service =="
# The game runs as an unprivileged, sandboxed user: if it were ever hacked, the attacker is not root.
id winterfest >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin winterfest
cat > /etc/systemd/system/winterfest.service <<EOF
[Unit]
Description=Winterfest game server
After=network.target

[Service]
WorkingDirectory=$DIR
ExecStart=$(command -v node) server.js
Environment=PORT=80
Restart=always
User=winterfest
AmbientCapabilities=CAP_NET_BIND_SERVICE
CapabilityBoundingSet=CAP_NET_BIND_SERVICE
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable winterfest
systemctl restart winterfest

chmod +x "$DIR/scripts/admin.sh"
ln -sf "$DIR/scripts/admin.sh" /usr/local/bin/winterfest
command -v ufw >/dev/null && ufw status | grep -q active && ufw allow 80/tcp || true

IP=$(curl -s https://ipv4.icanhazip.com || hostname -I | awk '{print $1}')
echo
echo "=============================================="
echo " Winterfest is running!  Students go to:"
echo "   http://$IP"
echo
echo " Teacher commands:"
echo "   htop                  watch CPU / RAM live"
echo "   winterfest newgame    start a game: 15 min snowball fight, 5 min owls, 5 min Evil Santa (newgame 10 5 5)"
echo "   winterfest boss 5     jump straight to a 5 min Evil Santa fight"
echo "   winterfest skip       jump to the next phase"
echo "   winterfest stop       end the game, back to free play"
echo "   winterfest url        print the link for students"
echo "   winterfest status     players, bots, time left"
echo "   winterfest bots 10    add 10 derpy bots"
echo "   winterfest nobots     remove all bots"
echo "   winterfest reset      reset everyone's progress"
echo "   winterfest logs       follow server log"
echo "   winterfest update     pull the latest version (of this branch: $BRANCH) and restart"
echo "   winterfest student add '<key>'   let a student run games over SSH (student_access.md)"
echo "=============================================="
