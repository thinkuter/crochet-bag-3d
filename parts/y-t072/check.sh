set -e
mkdir -p "$2"
node yarn/slider/stops.test.mjs
node checks/yarn/acc-t072.mjs "$1" "$2"
