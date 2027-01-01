import gzip,struct,json
g=gzip.decompress(open('../../src/assets/studio/desk.bin','rb').read());k=struct.unpack_from('<I',g)[0]
# The two monitors, the MacBook, then the picture on the left wall and the one on the right.
tags=(1,2,3,8,9);scr={t:[] for t in tags}
for x,y,z,r,g1,b,t in struct.iter_unpack("<hhhBBBB",g[8:8+10*k]):
 if t in scr:scr[t].append([x/2500,y/2500,z/2500])
assert all(len(t)==4 for t in scr.values())
open("../../src/assets/studio/planes.json","w").write(json.dumps([scr[t] for t in tags]))
print({t:scr[t][0] for t in tags})
