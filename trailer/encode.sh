#!/bin/sh
# Encode the two public trailer renditions and a clean, silent press take.
set -eu
cd "$(dirname "$0")/.."
reel=${REEL:-test-results/film}
p=${1:-all}
mkdir -p press media "$reel"
encode() {
  ffmpeg -y -v error -nostdin -hide_banner "$@"
}
if [ "$p" = press ] || [ "$p" = all ]; then
  encode -framerate 30 -i "$reel/raw/press/%04d.jpg" -frames:v 210 -an \
    -vf 'scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p' \
    -map_metadata -1 -movflags +faststart -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
    -c:v libx264 -threads 6 -preset slow -crf 16 -maxrate 12M -bufsize 13M -g 60 press/gameplay.mp4
fi
if [ "$p" = web ] || [ "$p" = all ]; then
  for rendition in '1920 1080 19.5 7600k trailer' '1280 720 20 3400k trailer-720'; do
    set -- $rendition
    encode -i "$reel/edit.mkv" -i "$reel/mix.wav" \
      -map 0:v -map 1:a -map_metadata -1 \
      -vf "scale=$1:$2:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p" \
      -movflags +faststart -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
      -c:v libx264 -threads 8 -preset slow -crf "$3" -maxrate "$4" -bufsize 8M -g 60 \
      -c:a aac -ar 48000 -b:a 192k -ac 2 -metadata title='Whalelight Chorus' -metadata:s:a:0 language=eng \
      "media/$5.mp4"
  done
fi
