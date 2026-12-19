set -e
mkdir -p "$2"
node yarn/checks/linking.test.mjs
node checks/yarn/acc-t011.mjs "$1" "$2"
