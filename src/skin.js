// One draw for the body, the tail and face. The close view adds fine guard hairs.
const tongue = oval(head, 0xf78f97, 0, -0.038, 0.074, 0.0068, 0.0048, 0.014, false);
function collectFace(low, tufts) {
  let p = [],
    nr = [],
    col = [],
    ii = [],
    ww = [],
    idx = [];
  head.updateMatrixWorld(true);
  head.traverse((o) => {
    if (!o.isMesh || tufts !== (o.material === strand)) return;
    // fur() puts the strands under their surface mesh. They must inherit
    // the same ear transform even when the mesh rotates against the skull.
    let part = o;
    while (part.parent !== head) part = part.parent;
    let eye = eyes.indexOf(part),
      lid = lids.indexOf(o),
      ear = ears.indexOf(part);
    let bone = o === tongue ? 46 : eye >= 0 ? 42 + eye : lid >= 0 ? 44 + lid : ear >= 0 ? 40 + ear : 39;
    let coloured = (o.material === coat || tufts) && o !== nose;
    let g = o.geometry;
    if (low && g === sph && o.scale.x < 0.0015) return;
    if (low && o.material === whisker) return;
    if (g === sph) g = new T.SphereGeometry(1, low ? 9 : 18, low ? 6 : 11);
    if (low && o.material === coat && g.userData.grid) g = g.userData.low;
    let m = o.matrixWorld,
      normal = new T.Matrix3().getNormalMatrix(m),
      a = V(),
      c = C(),
      i0 = p.length / 3;
    let { position: P, normal: N, color: colour } = g.attributes;
    for (let j = 0; j < P.count; j++) {
      a.fromBufferAttribute(P, j).applyMatrix4(m);
      p.push(a.x, a.y, a.z);
      a.fromBufferAttribute(N, j).applyMatrix3(normal).normalize();
      nr.push(a.x, a.y, a.z);
      if (colour) c.fromBufferAttribute(colour, j);
      else c.copy(o.material.color);
      if (o.material.map === irisMap) {
        let r = hypot(P.getX(j), P.getY(j));
        c.setHex(0xe2cf78)
          .lerp(C(0x526745), sm(0.54, 1, r))
          .multiplyScalar((1 - P.getY(j) * 0.54) * rn(0.86, 1.13));
      }
      if (o.material === shine) c.multiplyScalar(2.6);
      if (!coloured) c.r = -c.r - 0.0001;
      col.push(c.r, c.g, c.b);
      ii.push(bone, 0, 0, 0);
      ww.push(1, 0, 0, 0);
    }
    if (g.index) for (let k of g.index.array) idx.push(i0 + k);
    else for (let j = 0; j < P.count; j++) idx.push(i0 + j);
  });
  let g = new T.BufferGeometry();
  attr(g, 'position', p);
  attr(g, 'normal', nr);
  attr(g, 'color', col);
  if (!tufts) g.setIndex(idx);
  return attrs(g, ii, ww);
}
const nearBody = bodyMesh(0.004),
  farBody = bodyMesh(0.008),
  tailShape = makeTail();
const modelHigh = mergeGeometries([nearBody, collectFace(false, false), tailShape]),
  modelLow = mergeGeometries([farBody, collectFace(true, false), tailShape]);
const fuzz = mergeGeometries([hairMesh(nearBody, 62500), collectFace(false, true)]);
const coats = [
  ['こむぎ', 0xe39447, 0x8e411e, 1],
  ['すず', 0x99948d, 0x373634, 1],
  ['くろ', 0x322f30, 0x1f2021, 0],
  ['ゆき', 0xfff7ea, 0xf4e9ce, 0],
  ['あずき', 0x653c2c, 0x302321, 2],
  ['むぎ', 0xe9bd7d, 0xb97d42, 1],
  ['ハチ', 0x383439, 0x252526, 1],
  ['そら', 0xacbdcc, 0x59636d, 0],
  ['もも', 0xdba56d, 0x9e552c, 2],
  ['まめ', 0x9c7956, 0x3c2a20, 0],
  ['りん', 0xedcda5, 0x846041, 3],
  ['しお', 0xece5d5, 0xcfbd9d, 1],
  ['ルナ', 0x515159, 0x21212a, 0],
  ['ラテ', 0xba8253, 0x734026, 1],
  ['こてつ', 0x897969, 0x44352a, 1],
  ['みけ', 0xb46b34, 0x603a1c, 2],
  ['おもち', 0xfffbf3, 0xede8de, 0],
  ['ごま', 0x7d8383, 0x303737, 1],
  ['きなこ', 0xf5ae66, 0xb46834, 0],
  ['モカ', 0xe1c9b0, 0x432f24, 3],
];
function colorMat(id, furry) {
  let [name, b, d, pattern] = coats[id],
    m = new T.MeshLambertMaterial({ vertexColors: true, side: furry ? T.DoubleSide : T.FrontSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.baseCoat = { value: C(b) };
    s.uniforms.darkCoat = { value: C(d) };
    s.uniforms.pattern = { value: pattern };
    s.uniforms.catNo = { value: id };
    s.vertexShader =
      'uniform vec3 baseCoat,darkCoat; uniform float pattern,catNo;\n' +
      s.vertexShader.replace(
        '#include <color_vertex>',
        `
  #include <color_vertex>
  if(color.r<0.)vColor.r=-color.r;
  else {
   vec3 q=position;
   float ratio=color.g/max(.001,color.r);
   float white=smoothstep(.38,.85,ratio);
   float stripe=1.-smoothstep(.19,.372,ratio);
   float tone=clamp(color.r/(.765-.487*stripe+.23*white),.42,1.54);
   vec3 tint=mix(baseCoat,darkCoat,stripe);
   if(pattern==2.){
     float spot=sin(q.z*47.+catNo)+.74*sin(q.x*64.+q.y*21.)+.48*cos(q.y*57.-q.z*18.);
     tint=mix(tint,vec3(.034,.029,.025),smoothstep(.08,.22,spot));
     white=max(white,1.-smoothstep(-.66,-.52,spot));
   }
   if(pattern==3.){
     float point=skinIndex.x>=39.?smoothstep(.012,.059,q.z):skinIndex.x>=22.?1.:1.-smoothstep(.05,.12,q.y);
     if(skinIndex.x==40.||skinIndex.x==41.)point=1.;
     tint=mix(baseCoat,darkCoat,point);
   }
   if(pattern==1.||pattern==2.) tint=mix(tint,vec3(1.,.927,.824),white);
   vColor.rgb=tint*tone;
   if(catNo==0.)vColor.rgb=color;
  }`,
      );
    // restEar turns the pinna. Allow its soft edge and the hair on it to
    // compress together at paw level. Whiskers bend back along the floor.
    s.vertexShader = s.vertexShader.replace(
      '#include <skinning_vertex>',
      `#include <skinning_vertex>
      if (transformed.y < .006) {
        bool ear = skinIndex.x == 40. || skinIndex.x == 41.;
        bool whisker = skinIndex.x == 39. && color.r < 0. && abs(position.x) > .03;
        if (ear || whisker) {
          float y = transformed.y;
          transformed.y = .0006 + .0054 * exp((y - .006)/.0054);
          if (whisker) transformed.z -= .54 * (transformed.y - y);
        }
      }`,
    );
    if (furry)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''),
      );
  };
  m.customProgramCacheKey = () => (furry ? 'coat-hair' : 'coat-base');
  return m;
}
const rigCount = 48;
function makeRig(id) {
  let root = group(),
    bones = Array.from({ length: rigCount }, () => new T.Bone()),
    skel = new T.Skeleton(bones);
  function make(g, hair = false) {
    let o = new T.SkinnedMesh(g, colorMat(id, hair));
    o.bindMode = T.DetachedBindMode;
    o.bind(skel, new T.Matrix4());
    root.add(o);
    o.frustumCulled = false;
    o.castShadow = !hair;
    o.receiveShadow = !hair;
    return o;
  }
  let model = make(modelLow),
    hair = make(fuzz, true);
  hair.visible = false;
  return { root, model, hair, m: bones.map((b) => b.matrixWorld) };
}
