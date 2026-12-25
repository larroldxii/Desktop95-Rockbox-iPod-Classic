#!/bin/sh
# Builds the theme, and what the app needs to edit it, in all five looks. Usage, in the top folder: sh app/looks.sh <rockbox source>
set -e
R=$1
python3 theme/build.py "$R"
python3 styles/packs/packs.py
for look in 95 31 98 xp mac; do
  export D95_LOOK=$look
  python3 styles/startup/startup.py "$R"
  for part in theme/build styles/lists/lists styles/players/players styles/locks/locks; do D95_ROLES=1 python3 $part.py "$R"; done
done
unset D95_LOOK
python3 app/gen.py theme/out-roles/.rockbox "$R" styles/lists styles/players styles/startup styles/packs styles/locks
