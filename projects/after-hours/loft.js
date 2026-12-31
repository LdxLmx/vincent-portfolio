window.buildLoft = function (T, world, studio) {
  const prints = makePrints(T),
    rnd = prints.rng(32),
    pi = Math.PI,
    tau = 2 * pi,
    { sin, cos } = Math;
  const colors = ["#b43a17", "#e9c797", "#284962", "#34203f", "#e68522", "#93372b", "#dcd8ad"];
  function group(parent = world) {
    const g = new T.Group();
    parent.add(g);
    return g;
  }
  function mat(c) {
    return c.isMaterial ? c : new T.MeshStandardMaterial({ color: c, roughness: 0.82 });
  }
  const cache = new Map();
  function geometry(key, creator) {
    if (!cache.has(key)) cache.set(key, creator());
    return cache.get(key);
  }
  function mesh(parent, geo, m, x, y, z) {
    const obj = new T.Mesh(geo, mat(m));
    obj.position.set(x, y, z);
    parent.add(obj);
    obj.castShadow = !obj.material.isMeshBasicMaterial;
    obj.receiveShadow = true;
    return obj;
  }
  function box(p, x, y, z, a, b, c, m, r = 0) {
    if (r)
      return mesh(
        p,
        geometry([a, b, c, r].join(), () => new T.RoundedBoxGeometry(a, b, c, 2, r)),
        m,
        x,
        y,
        z,
      );
    const o = mesh(
      p,
      geometry("unit", () => new T.BoxGeometry()),
      m,
      x,
      y,
      z,
    );
    o.scale.set(a, b, c);
    return o;
  }
  function ball(p, x, y, z, a, b, c, m) {
    const o = mesh(
      p,
      geometry("round", () => new T.SphereGeometry(1, 22, 14)),
      m,
      x,
      y,
      z,
    );
    o.scale.set(a, b, c);
    return o;
  }
  function cyl(p, x, y, z, r, h, m, rb = r) {
    const o = mesh(
      p,
      geometry("cyl" + rb / r, () => new T.CylinderGeometry(1, rb / r, 1, 32)),
      m,
      x,
      y,
      z,
    );
    o.scale.set(r, h, r);
    return o;
  }
  function plane(p, x, y, z, w, h, m) {
    const o = mesh(
      p,
      geometry("face", () => new T.PlaneGeometry()),
      m,
      x,
      y,
      z,
    );
    o.scale.set(w, h, 1);
    o.castShadow = false;
    return o;
  }
  function textile(map, basic = false) {
    return basic
      ? new T.MeshBasicMaterial({ map })
      : new T.MeshStandardMaterial({ map, roughness: 1, emissiveMap: map, emissive: "#242023" });
  }
  function ao(p, x, y, z, w, h, a = 0.58) {
    const o = plane(
      p,
      x,
      y,
      z,
      w,
      h,
      new T.MeshBasicMaterial({ map: prints.shade, transparent: true, opacity: a, depthWrite: false }),
    );
    o.rotation.x = -pi / 2;
    o.renderOrder = 2;
    return o;
  }
  const dark = "#201b2a",
    edge = "#322840",
    wood = "#8f4a2c",
    light = "#ce814c",
    cream = "#f2ddac",
    brass = "#d8964a",
    red = "#ec5420",
    black = "#181725";
  const cut = "#282132",
    left = "#455266",
    back = "#595068";
  // Laminated plinth with two exposed faces, oak strip floor, skirting and shadow gaps.
  box(world, 0, -0.27, 0, 8.28, 0.47, 6.28, cut, 0.075);
  box(world, 0, -0.078, 0, 8.23, 0.09, 6.23, light, 0.025);
  box(world, 0, -0.46, 0, 8.09, 0.14, 6.1, "#1e192b", 0.05);
  const floors = ["#a35a35", "#995234", "#a15d43", "#ae6741", "#985334"].map((c) => textile(prints.wood(c)));
  for (let i = 0; i < 20; i++) {
    const start = i % 3 === 0 ? -0.5 : i % 3 === 1 ? 2.64 : -2.22;
    for (const [a, b] of [
      [-4.09, start],
      [start, 4.09],
    ])
      box(
        world,
        (a + b) / 2,
        -0.035,
        -2.925 + i * 0.305,
        b - a - 0.006,
        0.07,
        0.301,
        floors[Math.floor(rnd() * 5)],
      ).castShadow = false;
  }
  const height = 4.85;
  box(world, 0, 2.416, -3.11, 8.25, 4.89, 0.23, back);
  box(world, -4.11, 2.425, 0.013, 0.23, 4.85, 6.21, left);
  box(world, 0, height, -3.11, 8.37, 0.15, 0.32, cut, 0.026);
  box(world, -4.11, height, 0, 0.32, 0.15, 6.35, cut, 0.026);
  for (const [x, z] of [
    [4.065, -3.1],
    [-4.105, 3.06],
  ])
    box(world, x, 2.42, z, 0.28, height + 0.08, 0.28, cut, 0.026);
  box(world, 0.01, 0.15, -2.974, 8.1, 0.27, 0.1, wood);
  box(world, -3.96, 0.15, 0, 0.1, 0.27, 6.1, wood);
  for (const [x, z, w, h] of [
    [0, -2.8, 14, 1.3],
    [-3.89, 0, 1, 10],
    [2.66, -2.36, 3, 2],
    [-1.3, -2, 6, 2.7],
  ])
    ao(world, x, 0.01, z, w, h);
  // The window is drawn on a separate plane so that weather can be animated without re-uploading the skyline.
  const windowGroup = group();
  windowGroup.position.set(-3.941, 2.882, 0.025);
  windowGroup.rotation.y = pi / 2;
  const skies = [0, 1, 2].map(prints.skyline),
    sky = plane(windowGroup, 0, 0, 0, 4.96, 3.08, textile(skies[0], true));
  // Volumetric drifting winter snowfall (calm ambient flakes always, brisk festive blizzard when Track 3 is ON)
  const snowCount = 240,
    snowGeo = new T.BufferGeometry(),
    snowPos = new Float32Array(snowCount * 3),
    snowSeed = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowSeed[i * 3] = rnd();
    snowSeed[i * 3 + 1] = rnd();
    snowSeed[i * 3 + 2] = 0.65 + rnd() * 0.9;
    snowPos[i * 3] = (snowSeed[i * 3] - 0.5) * 4.82;
    snowPos[i * 3 + 1] = (snowSeed[i * 3 + 1] - 0.5) * 2.94;
    snowPos[i * 3 + 2] = 0.03 + (i % 5) * 0.012;
  }
  snowGeo.setAttribute("position", new T.BufferAttribute(snowPos, 3));
  const snowMat = new T.PointsMaterial({
    map: prints.snowFlake,
    color: "#fff8eb",
    size: 0.088,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const snow = new T.Points(snowGeo, snowMat);
  snow.frustumCulled = false;
  windowGroup.add(snow);
  for (const sign of [-1, 1]) {
    box(windowGroup, sign * 2.5, 0, 0.065, 0.16, 3.28, 0.22, dark);
    box(windowGroup, 0, sign * 1.565, 0.065, 5.16, 0.15, 0.22, dark);
    box(windowGroup, sign * 0.819, 0, 0.106, 0.062, 3.1, 0.14, black);
  }
  box(windowGroup, 0, 0.928, 0.108, 5, 0.064, 0.13, black);
  box(windowGroup, 0, -1.612, 0.18, 5.42, 0.16, 0.55, light, 0.025);
  box(windowGroup, 0, 1.73, 0.18, 5.54, 0.16, 0.25, wood, 0.025);
  for (let i = 0; i < 5; i++)
    box(windowGroup, 0, 1.51 - i * 0.097, 0.226, 5.13, 0.042, 0.175, "#534054", 0.012).rotation.x = -0.4;
  for (let s of [-2.18, 2.18]) box(windowGroup, s, 1.339, 0.292, 0.038, 0.54, 0.047, "#ac765e");
  cyl(windowGroup, -2.36, 0.76, 0.31, 0.011, 1.55, cream);
  ball(windowGroup, -2.36, -0.022, 0.31, 0.05, 0.085, 0.05, brass);
  // Silhouetted house plants, paperbacks and pinned sketches
  function plant(parent, x, y, z, k, base) {
    const p = group(parent);
    p.position.set(x, y, z);
    p.scale.setScalar(k);
    ao(p, 0, 0.012, 0, 1.08, 0.87);
    cyl(p, 0, 0.295, 0, 0.351, 0.59, base, 0.25);
    cyl(p, 0, 0.547, 0, 0.374, 0.125, base);
    cyl(p, 0, 0.613, 0, 0.325, 0.014, "#21162a");
    for (let i = 0; i < 17; i++) {
      const a = i * 2.396,
        h = 0.38 + rnd() * 0.84,
        len = 0.12 + rnd() * 0.59,
        dx = cos(a) * len,
        dz = sin(a) * len;
      const l = ball(
        p,
        dx * 0.74,
        0.61 + h * 0.61,
        dz * 0.74,
        0.124,
        h * 0.49 + 0.066,
        0.064,
        ["#3d874c", "#699259", "#206754", "#578044"][i % 4],
      );
      l.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx, h * 0.66, dz).normalize());
    }
    return p;
  }
  plant(windowGroup, -1.17, -1.525, 0.18, 0.44, cream);
  function books(p, x, y, z, n, size = 1) {
    for (let i = 0; i < n; i++) {
      const h = (0.38 + 0.27 * rnd()) * size,
        th = (0.065 + rnd() * 0.092) * size;
      box(p, x + th / 2, y + h / 2, z, th - 0.009, h, 0.426 * size, colors[(i + (i % 3) * 2) % 7]);
      if (i % 3 !== 0)
        box(p, x + th / 2, y + h * 0.75, z + 0.215 * size, th * 0.76, 0.028 * size, 0.009, cream);
      x += th;
    }
  }
  books(windowGroup, 0.94, -1.529, 0.19, 6, 0.84);
  function picture(x, y, w, h, map, depth = -2.899) {
    const p = group();
    p.position.set(x, y, depth);
    box(p, 0, 0, 0, w + 0.112, h + 0.112, 0.09, black, 0.015);
    plane(p, 0, 0, 0.051, w, h, textile(map));
    return p;
  }
  const posters = [0, 1, 2].map(prints.poster);
  const art = picture(0.345, 3.494, 1.359, 1.92, posters[0]);
  const clock = group();
  clock.position.set(-2.94, 3.845, -2.87);
  cyl(clock, 0, 0, 0, 0.46, 0.144, black).rotation.x = pi / 2;
  const clockMap = textile(prints.dial);
  clockMap.transparent = true;
  plane(clock, 0, 0, 0.075, 0.842, 0.842, clockMap);
  // Work-in-progress postcards and a cork rail.
  box(world, -1.53, 3.67, -2.924, 1.48, 0.108, 0.094, light);
  for (let j = 0; j < 3; j++) {
    const card = group();
    card.position.set(-2.04 + 0.506 * j, 3.44 + rnd() * 0.08, -2.86);
    card.rotation.z = (rnd() - 0.5) * 0.29;
    box(card, 0, 0, 0, 0.408, 0.55, 0.012, cream);
    plane(card, 0, 0.012, 0.01, 0.349, 0.423, textile(posters[(j + 1) % 3]));
    ball(card, 0, 0.22, 0.03, 0.03, 0.03, 0.025, red);
  }
  // Tall walnut shelving, record archive, small studio speaker and a camera.
  const shelves = group();
  shelves.position.set(2.596, 0, -2.52);
  box(shelves, 0, 1.816, -0.324, 2.27, 3.46, 0.068, "#40232a");
  for (let x of [-1.136, 1.136]) box(shelves, x, 1.807, 0.002, 0.117, 3.61, 0.774, wood, 0.023);
  for (let y of [0.17, 1.062, 1.878, 2.692, 3.565]) box(shelves, 0, y, 0, 2.4, 0.103, 0.804, light, 0.021);
  for (const y of [0.625, 1.47, 2.28, 3.12]) box(shelves, 0.135, y, 0.023, 0.084, 0.775, 0.722, wood);
  books(shelves, -1.013, 0.227, 0.101, 8, 1.13);
  books(shelves, 0.23, 1.117, 0.124, 6, 1);
  books(shelves, -0.984, 2.75, 0.102, 7, 1.13);
  for (const [x, y, w] of [
    [0.63, 0.54, 0.796],
    [-0.49, 1.4, 1.024],
  ]) {
    box(shelves, x, y, 0.012, w, 0.567, 0.68, "#a77c5e", 0.021);
    box(shelves, x, y + 0.26, 0.012, w + 0.033, 0.11, 0.707, "#bd9667", 0.016);
    box(shelves, x, y, 0.361, 0.33, 0.143, 0.026, brass);
    box(shelves, x, y, 0.38, 0.26, 0.097, 0.008, "#e3cda5");
  }
  const camera = group(shelves);
  camera.position.set(-0.45, 2.157, 0.18);
  camera.rotation.y = 0.35;
  box(camera, 0, 0, 0, 0.742, 0.358, 0.299, black, 0.039);
  box(camera, 0, 0.184, 0, 0.75, 0.087, 0.297, "#c7bbaa", 0.018);
  box(camera, 0.025, 0.26, 0, 0.28, 0.125, 0.23, black, 0.023);
  cyl(camera, 0, -0.01, 0.198, 0.183, 0.208, "#423742").rotation.x = pi / 2;
  cyl(camera, 0, -0.01, 0.306, 0.141, 0.038, "#141828").rotation.x = pi / 2;
  for (let j = 0; j < 4; j++)
    box(shelves, 0.62, 1.994 + j * 0.082, 0.08, 0.673 + rnd() * 0.09, 0.072, 0.444, colors[j]).rotation.y =
      rnd() * 0.2;
  plant(shelves, 0.602, 2.747, 0.038, 0.358, red);
  plant(shelves, -0.362, 3.63, -0.011, 0.62, "#c56c37");
  for (let j = 0; j < 3; j++)
    box(shelves, 0.649, 3.67 + j * 0.092, 0.08, 0.68, 0.081, 0.429, colors[5 - j]).rotation.y = rnd() * 0.16;
  // Woven rug.
  const carpet = plane(world, -0.865, 0.019, 1.203, 4.091, 2.485, textile(prints.rug));
  carpet.rotation.x = -pi / 2;
  const artMat = art.children[1].material;
  const artEmBase = new T.Color("#221e24");
  const artEmGold = new T.Color("#735326");
  world.add(studio.group);
  return {
    art,
    windowGroup,
    sky,
    prints,
    tick(t, state) {
      const st = state || {};
      const skyIdx = Number.isFinite(st.sky) ? st.sky % 3 : 0;
      const artIdx = Number.isFinite(st.art) ? st.art % 3 : 0;
      sky.material.map = skies[skyIdx];
      artMat.map = posters[artIdx];
      const beat = Number.isFinite(st.beat) ? ((st.beat % 1) + 1) % 1 : 0;
      const beatHit = !st.still && st.playing ? Math.pow(1 - beat, 2.5) : 0;
      const stringsOn = Boolean(st.strings ?? (st.tracks && st.tracks[4]));
      artMat.emissive.copy(stringsOn ? artEmGold : artEmBase);
      artMat.emissiveIntensity = stringsOn ? 0.92 + beatHit * 0.24 : 0.65;

      const blizzard = Boolean(st.snow || st.rain || (st.tracks && st.tracks[3]));
      snowGeo.setDrawRange(0, blizzard ? snowCount : 78);
      snowMat.opacity = blizzard ? 0.9 + beatHit * 0.08 : 0.56;
      snowMat.size = blizzard ? 0.104 + beatHit * 0.018 : 0.072;
      const speedMul = blizzard ? 1.75 : 0.55;
      const swayMul = blizzard ? 0.34 : 0.16;
      const driftT = st.still ? 0 : t;
      for (let i = 0; i < snowCount; i++) {
        const sx0 = snowSeed[i * 3];
        const sy0 = snowSeed[i * 3 + 1];
        const sp = snowSeed[i * 3 + 2];
        const fall = (sy0 + driftT * 0.13 * sp * speedMul) % 1;
        const x = ((sx0 - 0.5) * 4.82 + sin(driftT * 0.72 * sp + i * 1.1) * swayMul + (blizzard ? driftT * 0.22 * sp : 0) + 2.41 + 9.64) % 4.82 - 2.41;
        const y = 1.46 - fall * 2.92;
        snowPos[i * 3] = x;
        snowPos[i * 3 + 1] = y;
      }
      snowGeo.attributes.position.needsUpdate = true;
    },
  };
};
