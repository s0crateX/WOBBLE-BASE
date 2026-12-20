import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { B_DNA_TWIST, DNA_BASE_INFO, type DnaBase } from '../lib/genetics';
import { detectSoftwareWebGL } from '../hooks/usePWA';

export type DnaPartKind = 'phosphate' | 'sugar' | 'base' | 'hbond' | 'nucleotide';
export type DnaViewPreset = 'helix' | 'nucleotide' | 'ladder' | 'core';

export interface DnaPartSelection {
  kind: DnaPartKind;
  base?: DnaBase;
  pairIndex?: number;
}

export const HELIX_SEQUENCE: DnaBase[] = [
  'A', 'T', 'C', 'G', 'G', 'C', 'T', 'A', 'A', 'G', 'C', 'T',
];

interface DnaHelix3DProps {
  untwist: number; // 0 = double helix, 1 = flat ladder
  spinSpeed: number; // 0..2.5
  paused: boolean;
  selectedPart: DnaPartSelection | null;
  viewPreset?: DnaViewPreset;
  maxDpr: number;
  resetSignal: number;
  onSelectPart: (part: DnaPartSelection) => void;
  onContextLost: () => void;
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _mat = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _posB = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _col = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

// Tetrahedral unit vectors for PO4 oxygen satellite atoms
const TETRA_DIRS: THREE.Vector3[] = [
  new THREE.Vector3(1, 1, 1).normalize(),
  new THREE.Vector3(1, -1, -1).normalize(),
  new THREE.Vector3(-1, 1, -1).normalize(),
  new THREE.Vector3(-1, -1, 1).normalize(),
];

/**
 * Beveled 5-carbon deoxyribose pentagon ring with subtle center hollow.
 */
function createDeoxyriboseGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const r = 0.25;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const hole = new THREE.Path();
  const hr = 0.085;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * hr;
    const y = Math.sin(a) * hr;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.032,
    bevelThickness: 0.032,
  });
  geo.center();
  return geo;
}

/**
 * Biochemically inspired bicyclic Purine geometry (fused 6-ring + 5-ring)
 * oriented along +X so base extends cleanly from backbone toward the helix center.
 */
function createPurineGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Outer silhouette combining a 5-member imidazole ring (left, attached to sugar)
  // fused seamlessly to a 6-member pyrimidine ring (right, facing H-bonds).
  shape.moveTo(-0.74, -0.14);
  shape.lineTo(-0.56, -0.27);
  shape.lineTo(-0.22, -0.22);
  shape.lineTo(0.08, -0.30);
  shape.lineTo(0.46, -0.27);
  shape.lineTo(0.72, -0.13);
  shape.lineTo(0.72, 0.13);
  shape.lineTo(0.46, 0.27);
  shape.lineTo(0.08, 0.30);
  shape.lineTo(-0.22, 0.22);
  shape.lineTo(-0.56, 0.27);
  shape.lineTo(-0.74, 0.14);
  shape.closePath();

  // Inner aromatic ring cutout 1 (5-ring)
  const hole5 = new THREE.Path();
  hole5.absellipse(-0.46, 0, 0.11, 0.10, 0, Math.PI * 2, false, 0);
  shape.holes.push(hole5);

  // Inner aromatic ring cutout 2 (6-ring)
  const hole6 = new THREE.Path();
  hole6.absellipse(0.24, 0, 0.17, 0.12, 0, Math.PI * 2, false, 0);
  shape.holes.push(hole6);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.028,
    bevelThickness: 0.028,
  });
  geo.center();
  // Rotate so the flat ring plate lies in the XZ plane (classic Watson-Crick base stacking!)
  geo.rotateX(Math.PI / 2);
  return geo;
}

/**
 * Biochemically inspired monocyclic Pyrimidine hexagonal ring (T & C).
 */
function createPyrimidineGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.48, -0.15);
  shape.lineTo(-0.22, -0.28);
  shape.lineTo(0.22, -0.28);
  shape.lineTo(0.48, -0.15);
  shape.lineTo(0.48, 0.15);
  shape.lineTo(0.22, 0.28);
  shape.lineTo(-0.22, 0.28);
  shape.lineTo(-0.48, 0.15);
  shape.closePath();

  const hole6 = new THREE.Path();
  hole6.absellipse(0, 0, 0.16, 0.11, 0, Math.PI * 2, false, 0);
  shape.holes.push(hole6);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.028,
    bevelThickness: 0.028,
  });
  geo.center();
  geo.rotateX(Math.PI / 2);
  return geo;
}

/**
 * Procedural crisp high-DPI badge texture for A/T/C/G base labels and 5'/3' end caps.
 */
function createBadgeTexture(
  label: string,
  bgColor: string,
  textColor: string,
  borderColor: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = '800 74px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

export const DnaHelix3D: React.FC<DnaHelix3DProps> = ({
  untwist,
  spinSpeed,
  paused,
  selectedPart,
  viewPreset = 'helix',
  maxDpr,
  resetSignal,
  onSelectPart,
  onContextLost,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    untwist,
    spinSpeed,
    paused,
    selectedPart,
    viewPreset,
    onSelectPart,
    onContextLost,
  });
  propsRef.current = {
    untwist,
    spinSpeed,
    paused,
    selectedPart,
    viewPreset,
    onSelectPart,
    onContextLost,
  };

  const triggerRenderRef = useRef<(() => void) | null>(null);
  const applyPresetRef = useRef<((preset: DnaViewPreset) => void) | null>(null);

  useEffect(() => {
    triggerRenderRef.current?.();
  }, [untwist, spinSpeed, paused, selectedPart]);

  useEffect(() => {
    applyPresetRef.current?.(viewPreset);
  }, [viewPreset,resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(240, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      propsRef.current.onContextLost();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.86;
    // Supersample small labels on 1x displays and limit fullscreen GPU load.
    const pixelBudget = isSoftwareGl ? 800_000 : maxDpr <= 2 ? 1_600_000 : 3_000_000;
    const resizeBuffer = (w: number, h: number) => {
      const target = Math.min(maxDpr, Math.max(2, window.devicePixelRatio || 1));
      const ratio = Math.min(target, Math.max(1, Math.sqrt(pixelBudget / (w * h))));
      renderer.setDrawingBufferSize(w, h, ratio);
    };
    resizeBuffer(width, height);
    renderer.shadowMap.enabled = false; // Zero shadow map overhead on budget phones
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#EDF4FF', 16, 32);

    // Procedural studio environment map for crisp clearcoat highlights (zero network assets)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envTarget = pmrem.fromScene(room, 0.04);
    room.dispose();
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.52;
    pmrem.dispose();

    // Balanced studio lighting: warm key + cool sky fill + cool edge lighting
    const hemi = new THREE.HemisphereLight('#E0F2FE', '#EDE9FE', 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF7ED', 1.65);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#91DDFF', 1.35);
    rimLight.position.set(-7, -2, -6);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 65);
    const defaultCamPos = new THREE.Vector3(0, 0.0, 14.8);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 19;
    controls.target.set(0, 0, 0);

    const helixGroup = new THREE.Group();
    scene.add(helixGroup);

    const N = HELIX_SEQUENCE.length;
    const totalH = 7.0;
    const stepY = totalH / (N - 1);
    const radius = 1.72;

    // Shared high-detail molecular geometries
    const sugarGeo = createDeoxyriboseGeometry();
    const sugarOxyGeo = new THREE.SphereGeometry(0.085, 10, 8);
    const phosCoreGeo = new THREE.SphereGeometry(0.19, 16, 12);
    const phosOxyGeo = new THREE.SphereGeometry(0.07, 10, 8);
    const bondStickGeo = new THREE.CylinderGeometry(0.042, 0.042, 1, 8);
    const purineGeo = createPurineGeometry();
    const pyrimidineGeo = createPyrimidineGeometry();
    const hBondCapsuleGeo = new THREE.CapsuleGeometry(0.042, 0.24, 4, 8);
    hBondCapsuleGeo.rotateZ(Math.PI / 2); // Align along X rung axis
    const badgeGeo = new THREE.PlaneGeometry(0.56, 0.56);

    // Distinct tactile PBR materials (clearcoat glossy phosphates, satin rings, glowing H-bonds)
    const sugarMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.4,
      clearcoatRoughness: 0.28,
    });
    const sugarOxyMat = new THREE.MeshPhysicalMaterial({
      color: '#E11D48',
      roughness: 0.18,
      metalness: 0.18,
      clearcoat: 0.75,
    });
    const phosCoreMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.18,
      metalness: 0.24,
      clearcoat: 0.85,
      clearcoatRoughness: 0.15,
    });
    const phosOxyMat = new THREE.MeshPhysicalMaterial({
      color: '#FB7185',
      roughness: 0.22,
      metalness: 0.15,
      clearcoat: 0.7,
    });
    const bondStickMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.38,
      metalness: 0.25,
    });
    const ribbonMatA = new THREE.MeshPhysicalMaterial({
      color: '#7C5CFF',
      roughness: 0.36,
      metalness: 0.12,
      clearcoat: 0.5,
      clearcoatRoughness: 0.25,
    });
    const ribbonMatB = new THREE.MeshPhysicalMaterial({
      color: '#F97316',
      roughness: 0.36,
      metalness: 0.12,
      clearcoat: 0.5,
      clearcoatRoughness: 0.25,
    });
    const purineMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.55,
      clearcoatRoughness: 0.2,
    });
    const pyrimidineMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.3,
      metalness: 0.08,
      clearcoat: 0.55,
      clearcoatRoughness: 0.2,
    });
    const hBondMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.14,
      metalness: 0.08,
      emissive: '#38BDF8',
      emissiveIntensity: 0.55,
    });

    // Separate Purine & Pyrimidine metadata arrays for accurate raycasting
    const purineMeta: { base: DnaBase; pairIndex: number; strand: 0 | 1 }[] = [];
    const pyrimidineMeta: { base: DnaBase; pairIndex: number; strand: 0 | 1 }[] = [];
    const hBondMap: { pairIdx: number; slot: number; count: number }[] = [];

    HELIX_SEQUENCE.forEach((b1, pairIdx) => {
      const info1 = DNA_BASE_INFO[b1];
      const b2 = info1.pair;
      if (info1.ringType === 'purine') {
        purineMeta.push({ base: b1, pairIndex: pairIdx, strand: 0 });
        pyrimidineMeta.push({ base: b2, pairIndex: pairIdx, strand: 1 });
      } else {
        pyrimidineMeta.push({ base: b1, pairIndex: pairIdx, strand: 0 });
        purineMeta.push({ base: b2, pairIndex: pairIdx, strand: 1 });
      }
      for (let s = 0; s < info1.hBonds; s++) {
        hBondMap.push({ pairIdx, slot: s, count: info1.hBonds });
      }
    });

    // InstancedMeshes (~11 draw calls total for the entire detailed molecular studio model!)
    const sugarInst = new THREE.InstancedMesh(sugarGeo, sugarMat, N * 2);
    const sugarOxyInst = new THREE.InstancedMesh(sugarOxyGeo, sugarOxyMat, N * 2);
    const phosCoreInst = new THREE.InstancedMesh(phosCoreGeo, phosCoreMat, N * 2);
    const phosOxyInst = new THREE.InstancedMesh(phosOxyGeo, phosOxyMat, N * 2 * 4);
    // Only draw clusters between adjacent sugars.
    phosCoreInst.count = (N - 1) * 2;
    phosOxyInst.count = (N - 1) * 8;
    const glycosidicInst = new THREE.InstancedMesh(bondStickGeo, bondStickMat, N * 2);
    const purineInst = new THREE.InstancedMesh(purineGeo, purineMat, purineMeta.length);
    const pyrimidineInst = new THREE.InstancedMesh(pyrimidineGeo, pyrimidineMat, pyrimidineMeta.length);
    const hBondInst = new THREE.InstancedMesh(hBondCapsuleGeo, hBondMat, hBondMap.length);

    // One instanced label mesh for each base.
    const badgeTextures: Record<DnaBase, THREE.CanvasTexture> = {
      A: createBadgeTexture('A', '#BAE6FD', '#0C4A6E', '#241C47', maxAniso),
      T: createBadgeTexture('T', '#FEF08A', '#241C47', '#241C47', maxAniso),
      C: createBadgeTexture('C', '#FBCFE8', '#831843', '#241C47', maxAniso),
      G: createBadgeTexture('G', '#BBF7D0', '#14532D', '#241C47', maxAniso),
    };
    const badgeMats: Record<DnaBase, THREE.MeshBasicMaterial> = {
      A: new THREE.MeshBasicMaterial({ map: badgeTextures.A, alphaTest: 0.5, toneMapped: false }),
      T: new THREE.MeshBasicMaterial({ map: badgeTextures.T, alphaTest: 0.5, toneMapped: false }),
      C: new THREE.MeshBasicMaterial({ map: badgeTextures.C, alphaTest: 0.5, toneMapped: false }),
      G: new THREE.MeshBasicMaterial({ map: badgeTextures.G, alphaTest: 0.5, toneMapped: false }),
    };

    const badgeCounts: Record<DnaBase, number> = { A: 0, T: 0, C: 0, G: 0 };
    HELIX_SEQUENCE.forEach((b) => {
      badgeCounts[b]++;
      badgeCounts[DNA_BASE_INFO[b].pair]++;
    });
    const badgeInsts: Record<DnaBase, THREE.InstancedMesh> = {
      A: new THREE.InstancedMesh(badgeGeo, badgeMats.A, badgeCounts.A),
      T: new THREE.InstancedMesh(badgeGeo, badgeMats.T, badgeCounts.T),
      C: new THREE.InstancedMesh(badgeGeo, badgeMats.C, badgeCounts.C),
      G: new THREE.InstancedMesh(badgeGeo, badgeMats.G, badgeCounts.G),
    };

    [
      sugarInst,
      sugarOxyInst,
      phosCoreInst,
      phosOxyInst,
      glycosidicInst,
      purineInst,
      pyrimidineInst,
      hBondInst,
      badgeInsts.A,
      badgeInsts.T,
      badgeInsts.C,
      badgeInsts.G,
    ].forEach((m) => {
      m.frustumCulled = false;
      helixGroup.add(m);
    });

    // Raycast tagging
    sugarInst.userData = { partKind: 'sugar' as DnaPartKind };
    sugarOxyInst.userData = { partKind: 'sugar' as DnaPartKind };
    phosCoreInst.userData = { partKind: 'phosphate' as DnaPartKind };
    phosOxyInst.userData = { partKind: 'phosphate' as DnaPartKind };
    purineInst.userData = { partKind: 'base' as DnaPartKind, ring: 'purine' };
    pyrimidineInst.userData = { partKind: 'base' as DnaPartKind, ring: 'pyrimidine' };
    hBondInst.userData = { partKind: 'hbond' as DnaPartKind };

    // Smooth curved helical backbone ribbons (rebuilt smoothly when untwist changes)
    let ribbonMeshA: THREE.Mesh | null = null;
    let ribbonMeshB: THREE.Mesh | null = null;

    // Antiparallel 5' and 3' crisp floating end-cap sprites
    const tex5A = createBadgeTexture("5'", '#7C5CFF', '#FFFFFF', '#241C47', maxAniso);
    const tex3A = createBadgeTexture("3'", '#7C5CFF', '#FFFFFF', '#241C47', maxAniso);
    const tex3B = createBadgeTexture("3'", '#F97316', '#FFFFFF', '#241C47', maxAniso);
    const tex5B = createBadgeTexture("5'", '#F97316', '#FFFFFF', '#241C47', maxAniso);
    const sprite5A = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex5A, transparent: true }));
    const sprite3A = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex3A, transparent: true }));
    const sprite3B = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex3B, transparent: true }));
    const sprite5B = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex5B, transparent: true }));
    [sprite5A, sprite3A, sprite3B, sprite5B].forEach((sp) => {
      sp.scale.set(0.56, 0.56, 1);
      helixGroup.add(sp);
    });

    const interactables: THREE.Object3D[] = [
      sugarInst,
      sugarOxyInst,
      phosCoreInst,
      phosOxyInst,
      ...Object.values(badgeInsts),
      purineInst,
      pyrimidineInst,
      hBondInst,
    ];

    // Store local anchors separately so orbiting only updates the label transforms.
    const labels = HELIX_SEQUENCE.flatMap((first, pairIndex) =>
      [first, DNA_BASE_INFO[first].pair].map((base) => ({
        base, pairIndex, anchor: new THREE.Vector3(), highlighted: false,
      })),
    );
    const labelMeshes = Object.values(badgeInsts);
    for (const mesh of labelMeshes) {
      mesh.userData = { partKind: 'base', labels: [] };
      // Annotations should stay legible over transparent, dimmed atoms.
      const material = mesh.material as THREE.MeshBasicMaterial;
      material.transparent = true;
      material.depthWrite = false;
      material.depthTest = false;
      mesh.renderOrder = 3;
    }
    const facing = new THREE.Quaternion();
    const forward = new THREE.Vector3();

    function faceLabels() {
      facing.copy(helixGroup.quaternion).invert().multiply(camera.quaternion);
      forward.set(0, 0, 1).applyQuaternion(facing);
      for (const mesh of labelMeshes) mesh.count = 0;
      const selection = propsRef.current.selectedPart;
      const flat = currentUntwist > 0.92;
      // Reserve letters for reading the ladder or inspecting bases.
      const showBases = flat || selection?.kind === 'base' || selection?.kind === 'nucleotide';
      for (const end of [sprite5A, sprite3A, sprite3B, sprite5B]) {
        end.visible = ((flat || !selection) && Math.abs(forward.y) < 0.45 &&
          Math.abs(end.position.x * forward.x + end.position.z * forward.z) < radius * 0.94);
      }
      if (!showBases || Math.abs(forward.y) > 0.68) return;
      for (const label of labels) {
        const { anchor, base, highlighted } = label;
        // Skip end-on pairs before their two letters overlap.
        if (Math.abs(anchor.x * forward.x + anchor.z * forward.z) >
            0.84 * Math.hypot(anchor.x, anchor.z)) continue;
        if (selection?.kind === 'nucleotide' && !highlighted) continue;
        if(selection?.base && selection.base!==base && selection.pairIndex!==label.pairIndex) continue;
        const mesh = badgeInsts[base];
        const slot = mesh.count++;
        mesh.userData.labels[slot] = label;
        _pos.copy(anchor).addScaledVector(forward, 0.48);
        _scale.setScalar(selection?.kind === 'nucleotide' ? 1 : flat ? 0.88 : 0.94);
        mesh.setMatrixAt(slot, _mat.compose(_pos, facing, _scale));
      }
      for (const mesh of labelMeshes) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.boundingSphere = null;
      }
    }

    let currentUntwist = propsRef.current.untwist;
    let lastRibbonUntwist = -1;
    let currentRotY = 0;
    let camTransitioning = false;
    const highlightNucIdx = 4;

    function rebuildRibbons(ptsA: THREE.Vector3[], ptsB: THREE.Vector3[]) {
      const curveA = new THREE.CatmullRomCurve3(ptsA);
      const curveB = new THREE.CatmullRomCurve3(ptsB);
      const segs = isSoftwareGl ? 36 : 56;
      const radialSegs = isSoftwareGl ? 6 : 10;
      const geoA = new THREE.TubeGeometry(curveA, segs, 0.112, radialSegs, false);
      const geoB = new THREE.TubeGeometry(curveB, segs, 0.112, radialSegs, false);

      if (ribbonMeshA) {
        ribbonMeshA.geometry.dispose();
        ribbonMeshA.geometry = geoA;
      } else {
        ribbonMeshA = new THREE.Mesh(geoA, ribbonMatA);
        ribbonMeshA.userData = { partKind: 'phosphate' as DnaPartKind };
        helixGroup.add(ribbonMeshA);
      }

      if (ribbonMeshB) {
        ribbonMeshB.geometry.dispose();
        ribbonMeshB.geometry = geoB;
      } else {
        ribbonMeshB = new THREE.Mesh(geoB, ribbonMatB);
        ribbonMeshB.userData = { partKind: 'phosphate' as DnaPartKind };
        helixGroup.add(ribbonMeshB);
      }
    }

    function updateMoleculeTransforms(untwistVal: number) {
      const twistPerStep = THREE.MathUtils.lerp(B_DNA_TWIST, 0.0, untwistVal);
      const sel = propsRef.current.selectedPart;

      const dim = (material: THREE.Material, kind?: DnaPartKind) => {
        const muted = !!sel && sel.kind !== kind && sel.kind !== 'nucleotide';
        if(material.transparent !== muted) material.needsUpdate = true;
        material.transparent = muted;
        material.opacity = muted ? 0.35 : 1;
        material.depthWrite = !muted;
      };
      // Show individual oxygens only when studying their group.
      sugarOxyInst.visible = sel?.kind === 'sugar';
      phosOxyInst.visible = sel?.kind === 'phosphate';
      const single = sel?.kind === 'nucleotide';
      const mutedColor = '#c1c8db';
      dim(ribbonMatA);dim(ribbonMatB);
      dim(sugarMat,'sugar');dim(sugarOxyMat,'sugar');
      dim(phosCoreMat,'phosphate');dim(phosOxyMat,'phosphate');
      dim(purineMat,'base');dim(pyrimidineMat,'base');dim(hBondMat,'hbond');
      const ptsA: THREE.Vector3[] = [];
      const ptsB: THREE.Vector3[] = [];
      let purIdx = 0;
      let pyrIdx = 0;
      let oxyIdx = 0;

      for (let i = 0; i < N; i++) {
        const y = totalH / 2 - i * stepY;
        const angle = (i - N / 2) * twistPerStep;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);

        // Strand A and Strand B sugar positions
        const sx1 = cosA * radius;
        const sz1 = sinA * radius;
        const sx2 = -cosA * radius;
        const sz2 = -sinA * radius;

        const isNucRung = sel?.kind === 'nucleotide' && i === highlightNucIdx;
        const sScale1 = sel?.kind === 'sugar' || isNucRung ? 1.28 : 1.0;
        const sScale2 = sel?.kind === 'sugar' ? 1.28 : 1.0;

        // Deoxyribose Sugar Strand A
        _pos.set(sx1, y, sz1);
        _quat.setFromAxisAngle(_up, -angle + Math.PI * 0.5);
        _scale.setScalar(sScale1);
        _mat.compose(_pos, _quat, _scale);
        sugarInst.setMatrixAt(i * 2, _mat);
        _col.set(single && !isNucRung ? mutedColor : '#7C5CFF');
        sugarInst.setColorAt(i * 2, _col);

        // Sugar Ring Oxygen Atom (top vertex of pentagon)
        _pos.set(sx1, y + 0.21 * sScale1, sz1);
        _quat.identity();
        _scale.setScalar(sScale1);
        _mat.compose(_pos, _quat, _scale);
        sugarOxyInst.setMatrixAt(i * 2, _mat);

        // Deoxyribose Sugar Strand B
        _pos.set(sx2, y, sz2);
        _quat.setFromAxisAngle(_up, -angle - Math.PI * 0.5);
        _scale.setScalar(sScale2);
        _mat.compose(_pos, _quat, _scale);
        sugarInst.setMatrixAt(i * 2 + 1, _mat);
        _col.set(single ? mutedColor : '#7C5CFF');
        sugarInst.setColorAt(i * 2 + 1, _col);

        _pos.set(sx2, y - 0.21 * sScale2, sz2);
        _quat.identity();
        _scale.setScalar(sScale2);
        _mat.compose(_pos, _quat, _scale);
        sugarOxyInst.setMatrixAt(i * 2 + 1, _mat);

        // Phosphate PO4 cluster offset slightly outward along the helical groove
        const pAngle = angle + twistPerStep * 0.48;
        const pRad = radius + 0.04;
        const px1 = Math.cos(pAngle) * pRad;
        const pz1 = Math.sin(pAngle) * pRad;
        const py1 = y - stepY * 0.48;

        const px2 = -Math.cos(pAngle) * pRad;
        const pz2 = -Math.sin(pAngle) * pRad;
        const py2 = y - stepY * 0.48;

        ptsA.push(new THREE.Vector3(sx1, y, sz1));
        ptsB.push(new THREE.Vector3(sx2, y, sz2));
        if (i < N - 1) {
          ptsA.push(new THREE.Vector3(px1, py1, pz1));
          ptsB.push(new THREE.Vector3(px2, py2, pz2));
        }

        const pScale1 = sel?.kind === 'phosphate' || isNucRung ? 1.3 : 1.0;
        const pScale2 = sel?.kind === 'phosphate' ? 1.3 : 1.0;

        // Strand A PO4 core + 4 tetrahedral oxygens
        _pos.set(px1, py1, pz1);
        _quat.identity();
        _scale.setScalar(pScale1);
        _mat.compose(_pos, _quat, _scale);
        phosCoreInst.setMatrixAt(i * 2, _mat);
        _col.set(single && !isNucRung ? mutedColor : '#FF8A2B');
        phosCoreInst.setColorAt(i * 2, _col);

        for (let k = 0; k < 4; k++) {
          _pos.set(
            px1 + TETRA_DIRS[k].x * 0.19 * pScale1,
            py1 + TETRA_DIRS[k].y * 0.19 * pScale1,
            pz1 + TETRA_DIRS[k].z * 0.19 * pScale1,
          );
          _scale.setScalar(pScale1);
          _mat.compose(_pos, _quat, _scale);
          phosOxyInst.setMatrixAt(oxyIdx++, _mat);
        }

        // Strand B PO4 core + 4 tetrahedral oxygens
        _pos.set(px2, py2, pz2);
        _scale.setScalar(pScale2);
        _mat.compose(_pos, _quat, _scale);
        phosCoreInst.setMatrixAt(i * 2 + 1, _mat);
        _col.set(single ? mutedColor : '#FF8A2B');
        phosCoreInst.setColorAt(i * 2 + 1, _col);

        for (let k = 0; k < 4; k++) {
          _pos.set(
            px2 + TETRA_DIRS[k].x * 0.19 * pScale2,
            py2 + TETRA_DIRS[k].y * 0.19 * pScale2,
            pz2 + TETRA_DIRS[k].z * 0.19 * pScale2,
          );
          _scale.setScalar(pScale2);
          _mat.compose(_pos, _quat, _scale);
          phosOxyInst.setMatrixAt(oxyIdx++, _mat);
        }

        // Antiparallel 5' / 3' sprites at ends
        if (i === 0) {
          sprite5A.position.set(sx1, y + 0.56, sz1);
          sprite3B.position.set(sx2, y + 0.56, sz2);
        }
        if (i === N - 1) {
          sprite3A.position.set(sx1, y - 0.58, sz1);
          sprite5B.position.set(sx2, y - 0.58, sz2);
        }

        // Nitrogenous Base Rings (Purine = bicyclic ~1.48 wide, Pyrimidine = monocyclic ~0.98 wide)
        const b1 = HELIX_SEQUENCE[i];
        const info1 = DNA_BASE_INFO[b1];
        const b2 = info1.pair;

        const placeBase = (
          base: DnaBase,
          strandSign: 1 | -1,
          highlight: boolean,
        ) => {
          const info = DNA_BASE_INFO[base];
          const isPurine = info.ringType === 'purine';
          const halfLen = isPurine ? 0.72 : 0.48;
          const centerDist = radius - 0.28 - halfLen;
          const bx = strandSign * cosA * centerDist;
          const bz = strandSign * sinA * centerDist;

          // Glycosidic C1' bond connector from sugar to ring
          const gStartX = strandSign * cosA * (radius - 0.12);
          const gStartZ = strandSign * sinA * (radius - 0.12);
          const gEndX = strandSign * cosA * (radius - 0.34);
          const gEndZ = strandSign * sinA * (radius - 0.34);
          _pos.set(gStartX, y, gStartZ);
          _posB.set(gEndX, y, gEndZ);
          _mid.addVectors(_pos, _posB).multiplyScalar(0.5);
          _dir.subVectors(_posB, _pos);
          const gLen = _dir.length();
          _quat.setFromUnitVectors(_up, _dir.normalize());
          _scale.set(1, gLen, 1);
          _mat.compose(_mid, _quat, _scale);
          glycosidicInst.setMatrixAt(i * 2 + (strandSign === 1 ? 0 : 1), _mat);

          // Base Ring transform
          _pos.set(bx, y, bz);
          // Point purine's 5-ring toward sugar and 6-ring toward center
          const rotY = strandSign === 1 ? -angle + Math.PI : -angle;
          _quat.setFromAxisAngle(_up, rotY);
          _scale.set(
            highlight ? 1.08 : 1.0,
            highlight ? 1.55 : 1.0,
            highlight ? 1.15 : 1.0,
          );
          _mat.compose(_pos, _quat, _scale);
          _col.set(info.color);
          if (highlight) _col.offsetHSL(0, 0.06, 0.08);
          else if(sel?.base || sel?.kind==='nucleotide') _col.lerp(new THREE.Color('#d5dbea'),0.8);

          if (isPurine) {
            purineInst.setMatrixAt(purIdx, _mat);
            purineInst.setColorAt(purIdx, _col);
            purIdx++;
          } else {
            pyrimidineInst.setMatrixAt(pyrIdx, _mat);
            pyrimidineInst.setColorAt(pyrIdx, _col);
            pyrIdx++;
          }

          const label = labels[i * 2 + (strandSign === 1 ? 0 : 1)];
          label.anchor.copy(_pos);
          label.highlighted = highlight;
        };

        const b1Highlight =
          (sel?.kind === 'base' && (!sel.base || sel.base === b1)) || isNucRung;
        const b2Highlight = sel?.kind === 'base' && (!sel.base || sel.base === b2);

        placeBase(b1, 1, b1Highlight);
        placeBase(b2, -1, b2Highlight);

      }

      // Rebuild curved backbone ribbons whenever untwist changes measurably
      if (Math.abs(untwistVal - lastRibbonUntwist) > 0.008 || lastRibbonUntwist < 0) {
        rebuildRibbons(ptsA, ptsB);
        lastRibbonUntwist = untwistVal;
      }

      // Hydrogen-bond glowing bridges (2 parallel capsules for A=T, 3 for C≡G)
      hBondMap.forEach((hb, idx) => {
        const i = hb.pairIdx;
        const y = totalH / 2 - i * stepY;
        const angle = (i - N / 2) * twistPerStep;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const b1 = HELIX_SEQUENCE[i];
        const info1 = DNA_BASE_INFO[b1];
        const shift = info1.ringType === 'purine' ? -0.24 : 0.24;

        // Spread the 2 or 3 H-bonds across the lateral width of the base-pair ring edge
        const tangentX = -sinA;
        const tangentZ = cosA;
        const spread =
          hb.count === 2
            ? (hb.slot === 0 ? -0.105 : 0.105)
            : (hb.slot - 1) * 0.14;

        _pos.set(
          cosA * shift + tangentX * spread * (1 - untwistVal),
          y + spread * untwistVal,
          sinA * shift + tangentZ * spread * (1 - untwistVal),
        );
        _quat.setFromAxisAngle(_up, -angle);
        const hbScale = sel?.kind === 'hbond' ? 1.12 : 1.0;
        _scale.set(1.05, hbScale, hbScale);
        _mat.compose(_pos, _quat, _scale);
        hBondInst.setMatrixAt(idx, _mat);
        _col.set(sel?.kind === 'hbond' ? '#FF4FA3' : '#7DD3FC');
        hBondInst.setColorAt(idx, _col);
      });

      [
        sugarInst,
        sugarOxyInst,
        phosCoreInst,
        phosOxyInst,
        glycosidicInst,
        purineInst,
        pyrimidineInst,
        hBondInst,
      ].forEach((m) => {
        m.boundingSphere = null;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      });
    }

    let lastSelection = propsRef.current.selectedPart;
    updateMoleculeTransforms(currentUntwist);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Software-WebGL friendly paced loop + Render-on-Demand when paused & settled
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function needsContinuousFrame(): boolean {
      if (document.hidden) return false;
      const { paused: isPaused, spinSpeed: spd, untwist: targetUntwist } = propsRef.current;
      const morphing = currentUntwist !== targetUntwist;
      const spinning = !isPaused && spd > 0.01;
      return morphing || spinning || camTransitioning;
    }

    function renderStep() {
      if (disposed) return;
      renderDirty = false;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const { paused: isPaused, spinSpeed: spd, untwist: targetUntwist } = propsRef.current;

      if (currentUntwist !== targetUntwist || lastSelection !== propsRef.current.selectedPart) {
        currentUntwist = window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? targetUntwist
          : THREE.MathUtils.damp(currentUntwist, targetUntwist, 8, dt);
        if (Math.abs(currentUntwist - targetUntwist) < 0.002) currentUntwist = targetUntwist;
        lastSelection = propsRef.current.selectedPart;
        updateMoleculeTransforms(currentUntwist);
      }

      if (!isPaused && spd > 0.01) {
        currentRotY += dt * spd * 0.58;
        helixGroup.rotation.y = currentRotY;
      }

      if (camTransitioning) {
        const k = 1 - Math.exp(-7 * dt);
        camera.position.lerp(_camGoalPos, k);
        controls.target.lerp(_camGoalTarget, k);
        if (
          camera.position.distanceTo(_camGoalPos) < 0.05 &&
          controls.target.distanceTo(_camGoalTarget) < 0.05
        ) {
          camera.position.copy(_camGoalPos);
          controls.target.copy(_camGoalTarget);
          camTransitioning = false;
        }
      }

      controls.update();
      faceLabels();
      renderer.render(scene, camera);

      const done = () => {
        renderBusy = false;
        if (disposed) return;
        if (renderDirty || needsContinuousFrame()) {
          requestRender();
        }
      };

      if (isSoftwareGl) {
        afterDraw(done);
      } else {
        done();
      }
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(renderStep);
    }

    triggerRenderRef.current = requestRender;
    applyPresetRef.current = (preset: DnaViewPreset) => {
      if (preset === 'nucleotide') {
        currentRotY = (highlightNucIdx - N / 2) * B_DNA_TWIST * (1 - propsRef.current.untwist);
        helixGroup.rotation.y = currentRotY;
      }
      if (preset === 'helix') {
        // Face the tapped rung and keep it in frame as the camera moves in.
        const part=propsRef.current.selectedPart;
        const rung=part?.pairIndex ?? Math.floor(N/2);
        const targetY=part?.pairIndex != null ? (totalH/2-rung*stepY)*0.74 : 0;
        currentRotY=(rung-N/2)*B_DNA_TWIST*(1-propsRef.current.untwist);
        helixGroup.rotation.y=currentRotY;
        _camGoalPos.set(0,targetY,part?.pairIndex != null ? 10.6 : 14.8);
        _camGoalTarget.set(0,targetY,0);
      } else if (preset === 'nucleotide') {
        const nucY = totalH / 2 - highlightNucIdx * stepY;
        _camGoalPos.set(0.56, nucY + 0.4, 7.6);
        _camGoalTarget.set(0.56, nucY - 0.1, 0);
      } else if (preset === 'ladder') {
        _camGoalPos.set(0, 0, 14.1);
        _camGoalTarget.set(0, 0, 0);
        currentRotY = 0;
        helixGroup.rotation.y = 0;
      } else if (preset === 'core') {
        // Dramatic top-down axial view looking straight down the base-pair spiral core!
        _camGoalPos.set(0.2, 8.6, 4.4);
        _camGoalTarget.set(0, 0.2, 0);
      }
      const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (isReduced) {
        camera.position.copy(_camGoalPos);
        controls.target.copy(_camGoalTarget);
      }
      camTransitioning = !isReduced;
      requestRender();
    };

    controls.addEventListener('start', () => {
      camTransitioning = false;
    });
    controls.addEventListener('change', requestRender);

    const onVisibility = () => {
      if (!document.hidden && !disposed) {
        lastTime = performance.now();
        requestRender();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Tap-to-inspect raycasting (with drag threshold so orbiting never misfires)
    let downX = 0;
    let downY = 0;
    let multiTouch = false;
    const onPointerDown = (e: PointerEvent) => {
      multiTouch = !e.isPrimary;
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (multiTouch || dist > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(interactables.filter((object) => object.visible), false);
      if (hits.length > 0) {
        const hit = hits[0];
        const kind = hit.object.userData.partKind as DnaPartKind | undefined;
        if (!kind) return;
        if (kind === 'base' && typeof hit.instanceId === 'number') {
          const isPurine = hit.object.userData.ring === 'purine';
          const meta = hit.object.userData.labels?.[hit.instanceId] ??
            (isPurine ? purineMeta[hit.instanceId] : pyrimidineMeta[hit.instanceId]);
          propsRef.current.onSelectPart({
            kind: 'base',
            base: meta?.base,
            pairIndex: meta?.pairIndex,
          });
        } else {
          const id = hit.instanceId ?? 0;
          const pairIndex = kind === 'hbond' ? hBondMap[id]?.pairIdx :
             Math.floor(id / (hit.object === phosOxyInst ? 8 : 2));
          propsRef.current.onSelectPart({kind, pairIndex});
        }
        requestRender();
      }
    };

    const onContextLostEvent = (e: Event) => {
      e.preventDefault();
      propsRef.current.onContextLost();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLostEvent);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(240, Math.round(entry.contentRect.width));
      const h = Math.max(1, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      resizeBuffer(w, h);
      requestRender();
    });
    resizeObserver.observe(container);
    applyPresetRef.current(propsRef.current.viewPreset);

    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLostEvent);
      controls.dispose();
      helixGroup.children.forEach((child) => {
        if (child instanceof THREE.InstancedMesh) child.dispose();
      });

      if (ribbonMeshA) ribbonMeshA.geometry.dispose();
      if (ribbonMeshB) ribbonMeshB.geometry.dispose();

      [
        sugarGeo,
        sugarOxyGeo,
        phosCoreGeo,
        phosOxyGeo,
        bondStickGeo,
        purineGeo,
        pyrimidineGeo,
        hBondCapsuleGeo,
        badgeGeo,
      ].forEach((g) => g.dispose());

      [
        sugarMat,
        sugarOxyMat,
        phosCoreMat,
        phosOxyMat,
        bondStickMat,
        ribbonMatA,
        ribbonMatB,
        purineMat,
        pyrimidineMat,
        hBondMat,
        badgeMats.A,
        badgeMats.T,
        badgeMats.C,
        badgeMats.G,
        sprite5A.material,
        sprite3A.material,
        sprite3B.material,
        sprite5B.material,
      ].forEach((m) => m.dispose());

      [
        badgeTextures.A,
        badgeTextures.T,
        badgeTextures.C,
        badgeTextures.G,
        tex5A,
        tex3A,
        tex3B,
        tex5B,
      ].forEach((t) => t.dispose());

      envTarget.dispose();
      renderer.dispose();
    };
  }, [maxDpr]);

  return (
    <div
      ref={mountRef}
      data-testid="dna-3d-viewport"
      className="w-full h-full relative select-none"
      aria-label="Interactive 3D DNA double helix model"
    />
  );
};
