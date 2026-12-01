#!/bin/zsh
# usage: cpu.sh <pgrep pattern for the app's main process>
# Average %CPU (of one core) of the main process and its GPU and renderer
# children over ~10 s (Chromium/Electron). For a plain browser tab, point it at
# the browser and read the renderer line.
PAT=${1:?pgrep pattern for the main process}
M=$(pgrep -f "$PAT" | head -1)
[[ -z $M ]] && { echo "no process matches $PAT"; exit 1; }
G=$(ps -axo pid,ppid,command | awk -v m=$M '$2==m && /gpu-process/ {print $1}' | head -1)
R=$(ps -axo pid,ppid,command | awk -v m=$M '$2==m && /type=renderer/ && !/extension/ {print $1}' | head -1)
if [[ $(uname) == Darwin ]]; then
  top -l 3 -s 5 -stats pid,cpu -pid $M -pid $G -pid $R | awk -v m=$M -v g=$G -v r=$R '
    /^PID/{n++} n==3 && $1==m{print "main",$2} n==3 && $1==g{print "gpu",$2} n==3 && $1==r{print "renderer",$2}'
else
  top -b -d 5 -n 3 -p $M,$G,$R | awk -v m=$M -v g=$G -v r=$R '
    /^ *PID/{n++} n==3 && $1==m{print "main",$9} n==3 && $1==g{print "gpu",$9} n==3 && $1==r{print "renderer",$9}'
fi
