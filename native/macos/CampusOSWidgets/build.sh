#!/bin/zsh
# Builds CampusOS Widgets and installs it into ~/Applications.
# No Xcode project, App Store account, or paid certificate is needed: the app
# is compiled with clang and ad-hoc signed for local use.
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$DIR/../../.." && pwd)"
APP_NAME="CampusOS Widgets"
BUILD="$DIR/build"
APP="$BUILD/$APP_NAME.app"
DEST="$HOME/Applications"

rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

echo "Compiling CampusOS Widgets…"
clang \
  -fobjc-arc \
  -O2 \
  -framework Cocoa \
  -framework WebKit \
  "$DIR/main.m" \
  -o "$APP/Contents/MacOS/CampusOSWidgets"

cp "$DIR/Info.plist" "$APP/Contents/Info.plist"

ICON_SRC="$ROOT/public/icons/icon-512.png"
if [[ -f "$ICON_SRC" ]]; then
  ICONSET="$BUILD/AppIcon.iconset"
  rm -rf "$ICONSET"
  mkdir -p "$ICONSET"
  for size in 16 32 128 256 512; do
    sips -z "$size" "$size" "$ICON_SRC" --out "$ICONSET/icon_${size}x${size}.png" >/dev/null
    double=$((size * 2))
    sips -z "$double" "$double" "$ICON_SRC" --out "$ICONSET/icon_${size}x${size}@2x.png" >/dev/null
  done
  iconutil -c icns "$ICONSET" -o "$APP/Contents/Resources/AppIcon.icns"
fi

echo "Signing (ad-hoc)…"
codesign --force --deep --sign - "$APP" >/dev/null

echo "Installing to $DEST/$APP_NAME.app…"
mkdir -p "$DEST"
rm -rf "$DEST/$APP_NAME.app"
cp -R "$APP" "$DEST/"

echo "Done. Open it from $DEST/$APP_NAME.app"
