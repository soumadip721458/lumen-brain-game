#!/usr/bin/env bash
set -euo pipefail

# Generates matching Android mipmap launcher icons (ic_launcher.png, ic_launcher_round.png,
# ic_launcher_foreground.png) and adaptive icon XML directly from public/icon-512.png
# so the installed Android APK icon matches the 512x512 App Store listing icon 100%.

SRC_ICON="${1:-public/icon-512.png}"
RES_DIR="${2:-android/app/src/main/res}"

if [ ! -f "$SRC_ICON" ]; then
  echo "Error: Source icon '$SRC_ICON' not found." >&2
  exit 1
fi

if ! command -v convert >/dev/null 2>&1; then
  echo "Error: ImageMagick 'convert' is required." >&2
  exit 1
fi

declare -A LAUNCHER_SIZES=(
  ["mdpi"]=48
  ["hdpi"]=72
  ["xhdpi"]=96
  ["xxhdpi"]=144
  ["xxxhdpi"]=192
)

declare -A FOREGROUND_SIZES=(
  ["mdpi"]=108
  ["hdpi"]=162
  ["xhdpi"]=216
  ["xxhdpi"]=324
  ["xxxhdpi"]=432
)

for density in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  dir="${RES_DIR}/mipmap-${density}"
  mkdir -p "$dir"

  size="${LAUNCHER_SIZES[$density]}"
  fg_size="${FOREGROUND_SIZES[$density]}"
  # Keep the icon artwork comfortably inside Android's 66% adaptive icon safe zone
  fg_inner=$(( (fg_size * 72) / 100 ))

  # 1. Standard square launcher icon (ic_launcher.png)
  convert "$SRC_ICON" -resize "${size}x${size}!" -strip PNG32:"${dir}/ic_launcher.png"

  # 2. Circular masked launcher icon (ic_launcher_round.png)
  radius=$(( size / 2 ))
  convert "$SRC_ICON" -resize "${size}x${size}!" -alpha set \
    \( +clone -alpha extract -fill black -colorize 100% \
       -fill white -draw "circle ${radius},${radius} ${radius},0" \) \
    -alpha off -compose CopyOpacity -composite -strip PNG32:"${dir}/ic_launcher_round.png"

  # 3. Adaptive icon foreground layer (ic_launcher_foreground.png)
  convert -size "${fg_size}x${fg_size}" xc:"#080C14" \
    \( "$SRC_ICON" -resize "${fg_inner}x${fg_inner}!" \) \
    -gravity center -composite -strip PNG32:"${dir}/ic_launcher_foreground.png"
done

# 4. Adaptive icon background color & XML definitions (Android 8.0+ / API 26+)
mkdir -p "${RES_DIR}/values" "${RES_DIR}/mipmap-anydpi-v26"

cat << 'EOF' > "${RES_DIR}/values/ic_launcher_background.xml"
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#080C14</color>
</resources>
EOF

cat << 'EOF' > "${RES_DIR}/mipmap-anydpi-v26/ic_launcher.xml"
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
EOF

cat << 'EOF' > "${RES_DIR}/mipmap-anydpi-v26/ic_launcher_round.xml"
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
EOF

# Remove any default Capacitor vector foreground overrides that could shadow mipmap PNGs
rm -f "${RES_DIR}/drawable/ic_launcher_foreground.xml" \
      "${RES_DIR}/drawable-v24/ic_launcher_foreground.xml" \
      "${RES_DIR}/drawable/ic_launcher_background.xml"

echo "Generated matching Android launcher icons in ${RES_DIR} from ${SRC_ICON}."
