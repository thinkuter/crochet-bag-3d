set -e
mkdir -p "$2"
node yarn/cord/tube.test.mjs
node checks/yarn/acc-t020.mjs "$1" "$2"
