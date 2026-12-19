set -e
mkdir -p "$2"
node yarn/checks/checks.test.mjs
node checks/yarn/acc-t010.mjs "$1" "$2"
