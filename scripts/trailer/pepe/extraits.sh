#!/bin/sh
# extraits.sh <name> <poster take:at> <take:from:to> [<take:from:to>] : one page clip (1600x900, 60 fps, sound at -16 LUFS), its poster and its card
set -e; S=$(cd "$(dirname "$0")/.." && pwd); OUT=${OUT:?}; N=$1; P=$2; A=$3; B=$4
part() { IFS=: ; set -- $1; unset IFS; T=$1; F=$2; E=$3; }
part "$A"; T1=$T F1=$F E1=$E; X="scale=1600:900:flags=lanczos,format=yuv420p,fps=60,settb=1/60000"
if [ -n "$B" ]; then part "$B"; D=$(python3 -c "print(round($E1-$F1-0.35,3))")
  L=$(python3 -c "print(round($E1-$F1+$E-$F-0.35,3))"); IN="-i $S/clips/$T1.mp4 -i $S/clips/$T1.wav -i $S/clips/$T.mp4 -i $S/clips/$T.wav"
  FC="[0:v]trim=$F1:$E1,setpts=PTS-STARTPTS,$X[a];[2:v]trim=$F:$E,setpts=PTS-STARTPTS,$X[b];[a][b]xfade=transition=fade:duration=0.35:offset=$D[v];[1:a]atrim=$F1:$E1,asetpts=PTS-STARTPTS[c];[3:a]atrim=$F:$E,asetpts=PTS-STARTPTS[d];[c][d]acrossfade=d=0.35[s]"
else L=$(python3 -c "print(round($E1-$F1,3))"); IN="-i $S/clips/$T1.mp4 -i $S/clips/$T1.wav"; FC="[0:v]trim=$F1:$E1,setpts=PTS-STARTPTS,$X[v];[1:a]atrim=$F1:$E1,asetpts=PTS-STARTPTS[s]"; fi
FO=$(python3 -c "print(round($L-0.5,3))")
# loudness measured first, then one plain gain and a limiter: the game's own dynamics are kept
I=$(ffmpeg -hide_banner -nostats $IN -filter_complex "$FC;[s]ebur128[o];[v]nullsink" -map "[o]" -f null - 2>&1 | awk '/I:/{v=$2} END{print v}'); G=$(python3 -c "print(round(-16-($I),2))")
ffmpeg -v error -y $IN -filter_complex "$FC;[s]volume=${G}dB,alimiter=limit=0.84:level=disabled,afade=t=in:d=0.15,afade=t=out:st=$FO:d=0.5[o]" -map "[v]" -map "[o]" -c:v libx264 -preset slow -crf 24 -maxrate 5500k -bufsize 11000k -profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -g 120 -c:a aac -b:a 160k -ar 48000 -movflags +faststart "$OUT/$N.mp4"
ffmpeg -v error -y -ss ${P#*:} -i "$S/clips/${P%%:*}.mp4" -frames:v 1 -vf scale=1600:900:flags=lanczos "$S/clips/$N-poster.png"
cwebp -quiet -q 84 "$S/clips/$N-poster.png" -o "$OUT/$N.webp"; cwebp -quiet -q 80 -resize 480 270 "$S/clips/$N-poster.png" -o "$OUT/$N-card.webp"
echo "$N ${L}s gain ${G} dB $(du -h "$OUT/$N.mp4" | cut -f1)"
