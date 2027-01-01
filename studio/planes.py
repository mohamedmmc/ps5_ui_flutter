import gzip,struct,json
g=gzip.decompress(open('mesh.gz','rb').read());k=struct.unpack_from('<I',g)[0]
scr=[[] for _ in range(3)]
for x,y,z,r,g1,b,t in struct.iter_unpack("<hhhBBBB",g[8:8+10*k]):
 if t in [1,2,3]:scr[t-1].append([x/2500,y/2500,z/2500])
print(scr)
assert all(len(t)==4 for t in scr)
open("planes.json","w").write(json.dumps(scr))
