#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
reel=${REEL:-test-results/film}
mkdir -p media/screenshots
still() {
  cwebp -quiet -mt -q 91 -resize 1920 1080 "$reel/stills/$1/$2.png" -o "media/screenshots/$3.webp"
}
still hatch 0122 01-dulse
still splitter 0017 02-prism
still move 0056 03-current
still tape 0080 04-side-b
still craft 0060 05-willow
still press 0091 06-chorus
still call 0213 07-harbour
# The actual title frame over the moving reef.
ffmpeg -nostdin -y -v error -ss 53.1 -i "$reel/edit.mkv" -frames:v 1 -q:v 2 -pix_fmt yuvj444p media/poster.jpg
