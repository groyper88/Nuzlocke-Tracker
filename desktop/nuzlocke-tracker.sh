#!/bin/sh
# Starts the app, and puts it into the applications menu.
here=$(dirname "$(readlink -f "$0")")
box="$here/chrome-sandbox"
case "$here" in *" "*) spaces=1 ;; esac
if { [ -n "$spaces" ] || [ "$(stat -c '%u %a' "$box")" != "0 4755" ]; } && ! unshare --user --map-root-user true 2>/dev/null; then
  text="This system blocks the browser sandbox that keeps web pages away from your files. Allow it for this app once, in a terminal:

  sudo chown root:root \"$box\"
  sudo chmod 4755 \"$box\"

Then start the app again."
  case "$here" in *" "*) text="Move this folder to a place without spaces in its path, then start the app again. It is now in: $here" ;; esac
  echo "$text" >&2
  [ -t 2 ] || zenity --error --no-markup --text="$text" 2>/dev/null || kdialog --error "$text" 2>/dev/null
  exit 1
fi
apps="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$apps" && cat > "$apps/nuzlocke-tracker.desktop" <<END
[Desktop Entry]
Type=Application
Name=Nuzlocke Tracker
Exec="$here/nuzlocke-tracker"
Icon=$here/icon.png
Categories=Game;
StartupWMClass=nuzlocke-tracker-desktop
END
exec "$here/nuzlocke-tracker-app" "$@"
