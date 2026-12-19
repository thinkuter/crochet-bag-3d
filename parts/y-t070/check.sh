set -e
mkdir -p "$2"
node yarn/checks/slider-check.test.mjs
node checks/yarn/acc-t070.mjs "$1" "$2"
