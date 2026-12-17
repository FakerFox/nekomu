// Names are stable save values. The same swatches appear on the model and badges.
const collarColors = new Map([
  ['red', ['Червоний', '#d83340']], ['blue', ['Синій', '#2476c7']],
  ['green', ['Зелений', '#139b76']], ['yellow', ['Жовтий', '#f6ac16']],
  ['pink', ['Рожевий', '#f579a3']], ['violet', ['Фіолетовий', '#9261cd']],
]);
let collarArt;
function makeCollarArt() {
  // Trace the neck field in the rest pose. Weight the strap like the skin
  // immediately beneath it, including when the head turns back in sleep.
  const pos = [], indices = [], bones = [], weights = [], colors = [];
  const axis = V(0, .54, .84).normalize();
  const n = 40;
  const profile = [[-.009, .001], [-.009, .005], [-.007, .007], [.007, .007], [.009, .005], [.009, .001]];
  const stride = profile.length;
  let clasp, claspBones, claspWeights;
  for (let i = 0; i < n; i++) {
    const a = TAU * i / n;
    const radial = V(sin(a), -axis.z * cos(a), axis.y * cos(a));
    for (const [j, [offset, lift]] of profile.entries()) {
      const p = V(0, .261, .158).addScaledVector(axis, offset);
      for (let k = 0; k < 12; k++) p.addScaledVector(radial, -field(p.x, p.y, p.z));
      const [ids, w] = influences(p.x, p.y, p.z);
      bones.push(...ids);
      weights.push(...w);
      p.addScaledVector(radial, lift);
      if (i === 0 && j === 2) {
        clasp = p;
        claspBones = ids;
        claspWeights = w;
      }
      pos.push(p.x, p.y, p.z);
      const shade = lift < .005 ? .38 : lift < .007 ? .66 : 1;
      colors.push(shade, shade, shade);
      const u = i * stride + j, v = ((i + 1) % n) * stride + j;
      const next = j + 1 === stride ? 1 - stride : 1;
      indices.push(u, v, v + next, u, v + next, u + next);
    }
  }
  const strap = attrs(new T.BufferGeometry(), bones, weights);
  attr(strap, 'position', pos);
  attr(strap, 'color', colors);
  strap.setIndex(indices);
  strap.computeVertexNormals();

  // Bind the whole bell to one point of the strap so the loop stays attached.
  const bell = mergeGeometries([
    new T.TorusGeometry(.0075, .002, 6, 14).translate(0, -.004, .004),
    new T.SphereGeometry(.015, 18, 12).translate(0, -.023, .01),
    new T.TorusGeometry(.015, .0014, 6, 18).rotateX(PI / 2).translate(0, -.023, .01),
  ]).translate(clasp.x, clasp.y, clasp.z);
  const count = bell.attributes.position.count;
  attrs(bell, Array(count).fill(claspBones).flat(), Array(count).fill(claspWeights).flat());
  return { strap, bell };
}

function setCollar(c, collar, bell) {
  c.collar = collarColors.has(collar) ? collar : null;
  c.bell = !!c.collar && bell === true;
  if (!c.collar && !c.strap) return;
  const art = collarArt ??= makeCollarArt();
  function attach(geometry, material) {
    // A collar can be added while this cat is already crossing the doorway.
    material.clippingPlanes = c.model.material.clippingPlanes;
    const piece = new T.SkinnedMesh(geometry, material);
    piece.bindMode = T.DetachedBindMode;
    piece.bind(c.model.skeleton, new T.Matrix4());
    piece.frustumCulled = false;
    piece.receiveShadow = true;
    c.root.add(piece);
    return piece;
  }
  if (c.collar) {
    c.strap ??= attach(art.strap, mat(0xffffff, { vertexColors: true }));
    c.strap.material.color.set(collarColors.get(c.collar)[1]);
    if (c.bell) c.charm ??= attach(art.bell, mat(0xffc32a, { metalness: .22, roughness: .24 }));
  }
  c.strap.visible = !!c.collar;
  if (c.charm) c.charm.visible = c.bell;
}
