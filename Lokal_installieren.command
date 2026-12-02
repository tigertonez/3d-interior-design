#!/bin/sh
set -eu

source_dir=$(CDPATH= cd "$(dirname "$0")" && pwd -P)
target_dir="$HOME/Projects/First-Floor-Studio"

if [ "$source_dir" = "$target_dir" ]; then
  printf 'First Floor Studio liegt bereits hier:\n%s\n' "$target_dir"
elif [ -e "$target_dir" ] || [ -L "$target_dir" ]; then
  printf 'Der Zielpfad existiert bereits. Die Dateien dort wurden beibehalten.\n%s\n' "$target_dir"
else
  mkdir -p "$HOME/Projects"
  staging_dir=$(mktemp -d "$HOME/Projects/.first-floor-studio.XXXXXX")
  trap 'rm -rf "$staging_dir"' EXIT
  rsync -a --exclude='/node_modules/' --exclude='/.openai/' --exclude='/.DS_Store' \
    --exclude='/First_Floor_Studio_Dachgeschoss.html' "$source_dir/" "$staging_dir/First-Floor-Studio/"
  # macOS mv -n schützt einen Zielordner, der während des Kopierens angelegt wurde.
  mv -n "$staging_dir/First-Floor-Studio" "$HOME/Projects/"
  if [ -d "$staging_dir/First-Floor-Studio" ]; then
    printf 'Der Zielpfad wurde inzwischen angelegt. Die Dateien dort wurden beibehalten.\n%s\n' "$target_dir"
  else
    printf 'First Floor Studio wurde hier abgelegt:\n%s\n' "$target_dir"
  fi
fi

open "$target_dir"
