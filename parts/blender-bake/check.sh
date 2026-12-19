set -e
"$BLENDER" -b --factory-startup -P blender/bake_textures.py -- "$2"
"$BLENDER" -b --factory-startup --python checks/png-check.py -- "$2"
