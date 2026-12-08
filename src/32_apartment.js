// ===== the apartment: one instance, moved to whichever door the player approaches =====
// Apartment-local frame (right-hand apartment): x=0 is the stairwell side wall, +x goes away
// from the stairwell, +z is the entrance (courtyard) facade. The left apartment is mirrored.
const APT = new Space('apt');
const APT_DOORS = {};
function buildApartment() {
  BUILD = APT; const A = APT.group;
  const RM = [
    { n: 'hall', x0: 0.2, x1: 2.5, z0: -0.3, z1: 1.3, wall: M.wpHall, floor: M.lino, holes: [{ w: 'x0', a0: 0.15, a1: 0.95, y1: 2.05 }, { w: 'z0', a0: 0.2, a1: 1.4, y1: 2.2 }, { w: 'z1', a0: 1.45, a1: 2.25, y1: 2.05 }, { w: 'x1', a0: 0.4, a1: 1.0, y1: 2.0 }] },
    { n: 'wc', x0: 2.6, x1: 3.5, z0: -0.3, z1: 1.3, wall: M.wcWall, floor: M.bathFloor, holes: [{ w: 'x0', a0: 0.4, a1: 1.0, y1: 2.0 }] },
    { n: 'kids', x0: 0.2, x1: 3.5, z0: 1.4, z1: 5.2, wall: M.wpKids, floor: M.parquet, holes: [{ w: 'z0', a0: 1.45, a1: 2.25, y1: 2.05 }, { w: 'z1', a0: 1.1, a1: 2.6, y0: 0.85, y1: 2.35 }] },
    { n: 'living', x0: 3.6, x1: 7.8, z0: -0.3, z1: 5.2, wall: M.wpLiving, floor: M.parquet, holes: [{ w: 'z0', a0: 3.95, a1: 4.75, y1: 2.05 }, { w: 'z1', a0: 4.95, a1: 6.45, y0: 0.85, y1: 2.35 }] },
    { n: 'corr', x0: 0.2, x1: 7.8, z0: -1.4, z1: -0.4, wall: M.wpHall, floor: M.lino, holes: [{ w: 'z1', a0: 0.2, a1: 1.4, y1: 2.2 }, { w: 'z1', a0: 3.95, a1: 4.75, y1: 2.05 }, { w: 'z0', a0: 2.2, a1: 3.0, y1: 2.05 }, { w: 'z0', a0: 3.5, a1: 4.1, y1: 2.0 }, { w: 'z0', a0: 6.0, a1: 6.8, y1: 2.05 }] },
    { n: 'bed', x0: 0.2, x1: 3.2, z0: -5.2, z1: -1.5, wall: M.wpBed, floor: M.parquet, holes: [{ w: 'z1', a0: 2.2, a1: 3.0, y1: 2.05 }, { w: 'z0', a0: 0.95, a1: 2.45, y0: 0.85, y1: 2.35 }] },
    { n: 'bath', x0: 3.3, x1: 4.9, z0: -3.4, z1: -1.5, wall: M.bathWall, floor: M.bathFloor, holes: [{ w: 'z1', a0: 3.5, a1: 4.1, y1: 2.0 }, { w: 'x1', a0: -2.6, a1: -2.0, y0: 1.75, y1: 2.25 }] },
    { n: 'kit', x0: 5.0, x1: 7.8, z0: -4.0, z1: -1.5, wall: M.kitWall, floor: M.linoKit, holes: [{ w: 'z1', a0: 6.0, a1: 6.8, y1: 2.05 }, { w: 'x0', a0: -2.6, a1: -2.0, y0: 1.75, y1: 2.25 }, { w: 'z0', a0: 5.3, a1: 6.0, y1: 2.1 }, { w: 'z0', a0: 6.1, a1: 7.5, y0: 0.85, y1: 2.35 }] },
    { n: 'loggia', x0: 5.0, x1: 7.8, z0: -5.4, z1: -4.1, wall: M.concreteWall, floor: M.concrete, skip: ['z0'], skirt: false, holes: [{ w: 'z1', a0: 5.3, a1: 6.0, y1: 2.1 }, { w: 'z1', a0: 6.1, a1: 7.5, y0: 0.85, y1: 2.35 }] }
  ];
  for (const r of RM) room(Object.assign({ parent: A }, r));
  // walkable floor over the whole footprint (thresholds included)
  surf(A, 0, 7.8, -5.5, 5.2, 0);
  // the outside of the loggia is open above the parapet: keep the player in
  col(A, 5.0, 7.8, 0, 2.6, -5.6, -5.4);
  arch(A, { axis: 'x', c: -0.35, a0: 0.2, a1: 1.4, h: 2.2 });
  // entrance door: padded leatherette, peephole, number plate outside
  const plateC = document.createElement('canvas'); plateC.width = 128; plateC.height = 64;
  APT.plateTex = new THREE.CanvasTexture(plateC); APT.plateTex.colorSpace = THREE.SRGBColorSpace; APT.plateC = plateC;
  APT_DOORS.entrance = door(A, {
    axis: 'z', c: 0.1, t: 0.2, a0: 0.15, a1: 0.95, h: 2.05, swing: 1, hinge: 'a0', mat: M.padded, frame: M.doorPaint,
    opts: { sOpen: 'latch', sClose: 'thud', labels: [t('apartment.otkryt_dver'), t('apartment.zakryt_dver')] },
    decor: (p, off, lw, lh, th) => {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) sph(0.008, M.brass, -th / 2 - 0.004, 0.35 + j * 0.35, off - 0.25 + i * 0.25, p, { cast: false });
      cyl(0.009, 0.009, th + 0.02, M.brass, 0, 1.55, off, p, 10).rotation.z = Math.PI / 2;
      mesh(new THREE.PlaneGeometry(0.11, 0.055).rotateY(-Math.PI / 2), std({ map: APT.plateTex, roughness: 0.4, metalness: 0.3 }), -th / 2 - 0.006, 1.72, off, p, { cast: false });
    }
  });
  APT_DOORS.kids = door(A, { axis: 'x', c: 1.35, a0: 1.45, a1: 2.25, swing: 1, hinge: 'a0', glass: true });
  APT_DOORS.wc = door(A, { axis: 'z', c: 2.55, a0: 0.4, a1: 1.0, h: 2.0, swing: -1, hinge: 'a0' });
  APT_DOORS.living = door(A, { axis: 'x', c: -0.35, a0: 3.95, a1: 4.75, swing: 1, hinge: 'a0', glass: true });
  APT_DOORS.bed = door(A, { axis: 'x', c: -1.45, a0: 2.2, a1: 3.0, swing: -1, hinge: 'a0' });
  APT_DOORS.bath = door(A, { axis: 'x', c: -1.45, a0: 3.5, a1: 4.1, h: 2.0, swing: 1, hinge: 'a1' });
  APT_DOORS.kit = door(A, { axis: 'x', c: -1.45, a0: 6.0, a1: 6.8, swing: -1, hinge: 'a1', glass: true });
  // the start: the living room door and the kitchen are open, like in the evening at home
  APT_DOORS.living.target = 1; APT_DOORS.kit.target = 1;
  // living room from the original scene
  const LR = group(5.7, 0, 2.45, Math.PI, A);
  buildLiving(LR);
  buildHall(A); buildWC(A); buildKids(A); buildBedroom(A); buildBath(A); buildKitchen(A); buildCorridor(A); buildLoggia(A);
  bakeStatic(A);
  BUILD = null;
}
function setAptNumber(n, mirrored) {
  APT.plateTex.repeat.x = mirrored ? -1 : 1; APT.plateTex.offset.x = mirrored ? 1 : 0;
  const g = APT.plateC.getContext('2d');
  g.fillStyle = '#c8a850'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#5a4010'; g.lineWidth = 4; g.strokeRect(3, 3, 122, 58);
  g.fillStyle = '#2a1a08'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 34);
  APT.plateTex.needsUpdate = true;
}
