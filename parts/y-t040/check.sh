set -e
mkdir -p "$2"
node farm/solve-cdp.mjs pattern/bag.txt "$2/layout.json"
node yarn/pattern/adapter.test.mjs
node checks/yarn/acc-t040.mjs "$1" "$2"
