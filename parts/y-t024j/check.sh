set -e
mkdir -p "$2"
node yarn/sim/c11-jolt.test.mjs
SIM_MODULE=yarn/sim/c11-jolt.mjs SIM_PAGE=yarn/pages/cord-sim-jolt.html SIM_CREDIT=jolt node checks/yarn/acc-t024.mjs "$1" "$2"
