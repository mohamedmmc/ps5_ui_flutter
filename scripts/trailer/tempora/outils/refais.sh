# refais.sh "0 1 2" : films these shares of 6 again, then joins the picture
cd "$(dirname "$0")"; for k in $1; do node tourne.cjs $k 6 & done; wait
for k in 0 1 2 3 4 5; do echo "file 'part-$k.mp4'"; done > parts.txt; ffmpeg -v error -y -f concat -safe 0 -i parts.txt -c copy image.mp4 && echo image prête
