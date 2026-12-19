set -e
mkdir -p "$2"
node yarn/data/ct2yarn.test.mjs
node checks/yarn/acc-t012.mjs "$1" "$2"
