#!/bin/bash
# tourne.sh port plan… : one after the other
cd "$(dirname "$0")/../tournage"; p=$1; shift; for x in "$@"; do node pub.cjs $p ../film/plans/$x.js > ../film/log/$x.log 2>&1; grep -v "srv\|CONSOLE\|WebSocket\|^ *at " ../film/log/$x.log | cut -c1-200; p=$((p+1)); done
