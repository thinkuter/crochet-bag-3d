set -e
mkdir -p "$2"
node yarn/checks/look-check.test.mjs
node checks/yarn/acc-t071.mjs "$1" "$2"
