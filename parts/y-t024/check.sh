set -e
mkdir -p "$2"
node yarn/sim/c11.test.mjs
node checks/yarn/acc-t024.mjs "$1" "$2"
