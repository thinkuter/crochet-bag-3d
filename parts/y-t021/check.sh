set -e
mkdir -p "$2"
node yarn/cord/bake.test.mjs
node checks/yarn/acc-t021.mjs "$1" "$2"
