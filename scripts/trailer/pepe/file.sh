#!/bin/sh
# waits for the two running takes, then films the rest, three at a time
while pgrep -f "film.cjs 485" >/dev/null; do sleep 3; done
printf '%s\n' \
 "4861|4.5|13.5|braquage-a|{\"show\":\"heist\",\"seed\":51}" \
 "4862|43.5|15|braquage-b|{\"show\":\"heist\",\"seed\":51}" \
 "4863|0.6|32|enterrement-a|{\"show\":\"yard\",\"seed\":51}" \
 "4864|52.5|9|enterrement-b|{\"show\":\"yard\",\"seed\":51}" \
 "4865|3.5|10.5|docteur-a|{\"show\":\"clinic\",\"seed\":51,\"say\":\"cbcbc\"}" \
 "4866|30.5|20|docteur-b|{\"show\":\"clinic\",\"seed\":51,\"say\":\"cbcbc\"}" \
 "4867|0.5|31|duel|{\"show\":\"duel\",\"seed\":51,\"say\":\"cbcbc\"}" \
| tr '\n' '\0' | xargs -0 -P 3 -I{} sh -c 'IFS="|"; set -- $1; /usr/local/bin/node film.cjs "$1" "$2" "$3" "$4" "$5" > ../clips/$4.log 2>&1' _ {}
echo done > ../clips/FINI
