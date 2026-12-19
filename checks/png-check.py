# run inside Blender: blender -b --factory-startup --python checks/png-check.py -- <dir>
import bpy, sys, os
import numpy as np
d = sys.argv[sys.argv.index('--') + 1]
bad = 0
for n in ['sc_normal', 'sc_ao', 'sc_rough', 'bobble_normal', 'bobble_ao', 'bobble_rough']:
    p = os.path.join(d, n + '.png')
    if not os.path.exists(p): print('MISSING', p); bad += 1; continue
    im = bpy.data.images.load(p); w, h = im.size
    px = np.array(im.pixels[:]).reshape(-1, 4)[:, :3]
    sd = float(px.std()); print(n, w, h, 'std', round(sd, 4))
    if (w, h) != (1024, 1024) or sd < 0.01: print('FAIL', n); bad += 1
sys.exit(1 if bad else 0)
