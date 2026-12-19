set -e
"$BLENDER" -b --factory-startup -P blender/build_bag.py -- "$2"
node farm/glb-check.mjs "$2/bag.glb" 0.205,0.27 0.15,0.21 0.06,0.11
node farm/glb-check.mjs "$2/flap.glb" 0.2,0.26 0.06,0.14 0.01,0.11
node farm/glb-check.mjs "$2/stripe.glb" 0.2,0.26 0.006,0.045 0.002,0.04
