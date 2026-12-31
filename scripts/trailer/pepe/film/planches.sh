#!/bin/bash
# planches.sh out.jpg name… : 8 pictures of each filmed window, one row per window
cd "$(dirname "$0")/prises"; out=$1; shift; T=$(mktemp -d); i=0
for n in "$@"; do d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $n.mp4); ffmpeg -v error -y -i $n.mp4 -vf "fps=8/$d,scale=320:-1,drawbox=0:0:0:0,tile=8x1:nb_frames=8" -frames:v 1 $T/$(printf %02d $i).png & i=$((i+1)); done; wait
L=(); for f in $T/*.png; do L+=(-i $f); done; ffmpeg -v error -y "${L[@]}" -filter_complex "$(seq 0 $((i-1)) | sed 's/.*/[&]/' | tr -d '\n')vstack=inputs=$i" ../$out; rm -r $T
