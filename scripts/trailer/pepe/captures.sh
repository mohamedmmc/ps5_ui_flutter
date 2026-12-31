#!/bin/bash
# the page's pictures: screens photographed one by one, and frames of the takes
S=$(cd "$(dirname "$0")/.." && pwd); A=${A:?}; cd "$S"
out() { cwebp -quiet -q 86 -m 6 "$1" -o "$A/$2.webp"; }
still() { ffmpeg -v error -y -ss $2 -i clips/$1.mp4 -frames:v 1 photos/x-$3.png && out photos/x-$3.png $3; }
out photos/title.png title & out photos/menu.png menu & out photos/fridge.png fridge & out photos/friends.png friends & wait
out photos/newspaper.png newspaper & out photos/banque-36.png desk & out photos/sourire-65.5.png smile & out photos/phone-b.png phone & wait
still banque 9 sign & still banque 27 busted & still docteur-a 5 scale & still docteur-b 3 blame & still mariage 5 dance & still betises 6.5 groom & wait
still braquage-a 5 handsup & still braquage-b 6.5 stare & still enterrement-a 25 coffin & still enterrement-b 5 grave & still duel 22.5 duel & wait
