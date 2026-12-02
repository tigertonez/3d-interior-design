#!/bin/sh
cd "$(dirname "$0")" || exit
address='http://127.0.0.1:4173/'
if curl --fail --silent --max-time 2 "$address" | grep -Fq '<title>First Floor Studio'; then
  printf 'First Floor Studio läuft bereits auf %s\n' "$address"
  exec open "$address"
fi
if ! command -v node >/dev/null 2>&1; then
  export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
fi
if ! command -v node >/dev/null 2>&1; then
  printf 'Für die Vorschau brauchst du Node.js. Die gebündelte App kannst du in dist/index.html öffnen.\n' >&2
  exit 1
fi
exec node preview.mjs --open
