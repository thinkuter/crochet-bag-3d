set -e
node farm/solve-cdp.mjs pattern/bag.txt "$2/layout.json"
node -e "const n=(require(process.argv[1]).nodes||[]);const bad=n.filter(p=>!isFinite(p.x)||!isFinite(p.y)||!isFinite(p.z)).length;console.log('nodes',n.length,'bad',bad);if(n.length<200||bad)process.exit(1)" "$2/layout.json"
