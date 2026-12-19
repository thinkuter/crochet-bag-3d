set -e
mkdir -p src/parts
for f in checks/stubs/*.js; do b=$(basename "$f"); [ "$b" = yarn-stub.js ] && continue; [ -f "src/parts/$b" ] || cp "$f" "src/parts/$b"; done
node farm/check-page.mjs "$1" "$2"
