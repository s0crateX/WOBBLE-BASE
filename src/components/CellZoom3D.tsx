import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  B_DNA_TWIST,
  DNA_BASE_INFO,
  GENE_EXCERPT,
  ORGANIZATION_DNA,
  type DnaBase,
} from '../lib/genetics';
import { detectSoftwareWebGL } from '../hooks/usePWA';

interface CellZoom3DProps {
  zoomLevel: number; // 0 = Cell, 1 = Nucleus, 2 = Chromosome, 3 = DNA, 4 = Gene
  paused: boolean;
  maxDpr: number;
  resetSignal: number;
  onContextLost: () => void;
}

const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function buildXChromosome(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  bodyMat: THREE.Material,
  bandMat: THREE.Material,
  centromereMat: THREE.Material,
  telomereMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const radius = 0.24;
  const curveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 1.05, 0.06),
    new THREE.Vector3(-0.26, 0.42, 0.02),
    new THREE.Vector3(-0.18, 0.0, 0),
    new THREE.Vector3(-0.28, -0.46, -0.02),
    new THREE.Vector3(-0.58, -1.06, -0.06),
  ]);
  const curveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.56, 1.05, -0.06),
    new THREE.Vector3(0.26, 0.42, -0.02),
    new THREE.Vector3(0.18, 0.0, 0),
    new THREE.Vector3(0.28, -0.46, 0.02),
    new THREE.Vector3(0.58, -1.06, 0.06),
  ]);

  // G-bands are regions of each chromatid, so use the arm's surface.
  const segs = 50;
  const radial = 28;
  for (const curve of [curveL, curveR]) {
    const arm = trackGeo(new THREE.TubeGeometry(curve, segs, radius, radial, false));
    const stride = radial * 6;
    let previous = 0;
    for (const start of [9, 17, 32, 40]) {
      arm.addGroup(previous * stride, (start - previous) * stride, 0);
      arm.addGroup(start * stride, 2 * stride, 1);
      previous = start + 2;
    }
    arm.addGroup(previous * stride, (segs - previous) * stride, 0);
    group.add(new THREE.Mesh(arm, [bodyMat, bandMat]));
  }

  // Centromere collar linking both sister chromatids
  const centGeo = trackGeo(new THREE.SphereGeometry(0.29, 18, 14));
  const cent = new THREE.Mesh(centGeo, centromereMat);
  cent.scale.set(1.45, 0.72, 0.9);
  group.add(cent);

  // Telomere caps
  const capGeo = trackGeo(new THREE.SphereGeometry(0.253, 32, 24));
  [curveL.getPoint(0), curveL.getPoint(1), curveR.getPoint(0), curveR.getPoint(1)].forEach((pt) => {
    const cap = new THREE.Mesh(capGeo, telomereMat);
    cap.position.copy(pt);
    group.add(cap);
  });

  return group;
}

export const CellZoom3D: React.FC<CellZoom3DProps> = ({
  zoomLevel,
  paused,
  maxDpr,
  resetSignal,
  onContextLost,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ zoomLevel, paused, onContextLost });
  propsRef.current = { zoomLevel, paused, onContextLost };

  const requestRenderRef = useRef<(() => void) | null>(null);
  const applyZoomRef = useRef<((level: number, instant?: boolean) => void) | null>(null);

  useEffect(() => {
    applyZoomRef.current?.(zoomLevel);
  }, [zoomLevel, resetSignal]);

  useEffect(() => {
    requestRenderRef.current?.();
  }, [paused]);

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
    renderer.toneMappingExposure = 1.02;

    const pixelBudget = isSoftwareGl ? 750_000 : maxDpr <= 2 ? 1_500_000 : 2_600_000;
    const resizeBuffer = (w: number, h: number) => {
      const target = Math.min(maxDpr, Math.max(2, window.devicePixelRatio || 1));
      const ratio = Math.min(target, Math.max(1, Math.sqrt(pixelBudget / (w * h))));
      renderer.setDrawingBufferSize(w, h, ratio);
    };
    resizeBuffer(width, height);
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      mats.push(m);
      return m;
    };

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envTarget = pmrem.fromScene(room, 0.04);
    room.dispose();
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.58;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight('#E0F2FE', '#2E2566', 1.15);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#FFFDF5', 1.75);
    keyLight.position.set(6.5, 9, 8.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#7DD3FC', 1.25);
    rimLight.position.set(-7, 2.5, -6);
    scene.add(rimLight);
    const fillLight = new THREE.DirectionalLight('#C4B5FD', 0.52);
    fillLight.position.set(5, -5, -4);
    scene.add(fillLight);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 80);
    // Keep the membrane inside the frame on narrow phone viewports.
    const fitWidth = () => {
      camera.zoom = Math.min(1, camera.aspect / 0.92);
      camera.updateProjectionMatrix();
    };
    fitWidth();
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.6;
    controls.maxDistance = 18;

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    /* -----------------------------------------------------------------------
     * NESTED LEVEL GROUPS
     * Spatial nesting centered around origin so zooming smoothly travels
     * from Cell -> Nucleus -> Chromosome -> DNA -> Gene
     * ----------------------------------------------------------------------- */
    const cellGroup = new THREE.Group();
    const nucleusGroup = new THREE.Group();
    const chromosomeGroup = new THREE.Group();
    const dnaGroup = new THREE.Group();

    rootGroup.add(cellGroup, nucleusGroup, chromosomeGroup, dnaGroup);

    /* ==================== LEVEL 0: CELL + ORGANELLES ==================== */
    const cellMembraneMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 0.14,
        roughness: 0.14,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.12,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    );
    const cellShell = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(3.45, 64, 40)),
      cellMembraneMat,
    );
    cellShell.scale.set(1.12, 0.92, 0.98);
    cellShell.renderOrder = 4;
    cellGroup.add(cellShell);

    // Inner membrane folds are visible through a translucent outer membrane.
    const mitoBodyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#FB923C',
        roughness: 0.28,
        clearcoat: 0.6,
        transparent: true,
        opacity: 1,
      }),
    );
    const mitoBandMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FEF3C7',
        emissive: '#F59E0B',
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 1,
      }),
    );
    const mitoGeo = trackGeo(new THREE.CapsuleGeometry(0.275, 0.6, 10, 24));
    const folds = Array.from(
      { length: 9 },
      (_, i) =>
        new THREE.Vector3(
          (i % 2 ? 0.15 : -0.15) * (i === 0 || i === 8 ? 0.5 : 1),
          -0.36 + i * 0.09,
          0.074,
        ),
    );
    const mitoBandGeo = trackGeo(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(folds), 80, 0.031, 8, false),
    );
    [
      { p: [-2.25, 0.95, 0.85], r: [0.4, 0.3, -0.7] },
      { p: [2.35, -0.85, 0.72], r: [-0.3, 0.5, 0.6] },
      { p: [-1.85, -1.42, -0.65], r: [0.7, -0.4, 0.5] },
      { p: [1.95, 1.32, -0.82], r: [-0.6, 0.2, -0.5] },
    ].forEach(({ p, r }) => {
      const m = new THREE.Group();
      const body = new THREE.Mesh(mitoGeo, mitoBodyMat);
      m.add(body);
      body.renderOrder = 2;
      m.add(new THREE.Mesh(mitoBandGeo, mitoBandMat));
      m.position.set(p[0], p[1], p[2]);
      m.rotation.set(r[0], r[1], r[2]);
      cellGroup.add(m);
    });

    // Endoplasmic Reticulum (layered turquoise ribbons hugging nucleus)
    const erMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#2DD4BF',
        roughness: 0.3,
        clearcoat: 0.55,
        transparent: true,
        opacity: 1,
      }),
    );
    [1.62, 1.84, 2.06].forEach((rad, i) => {
      const arc = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(rad, 0.075, 10, 26, Math.PI * (0.68 - i * 0.08))),
        erMat,
      );
      arc.rotation.set(0.35 + i * 0.12, -0.45, Math.PI * 0.72);
      cellGroup.add(arc);
    });

    // Golgi Apparatus (stacked golden sacs)
    const golgiMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#FBBF24',
        roughness: 0.3,
        clearcoat: 0.55,
        transparent: true,
        opacity: 1,
      }),
    );
    [0, 1, 2].forEach((i) => {
      const sac = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.085, 0.58 - i * 0.11, 5, 10)),
        golgiMat,
      );
      sac.position.set(2.05 + i * 0.2, 0.35 - i * 0.14, -0.22);
      sac.rotation.z = -0.35;
      cellGroup.add(sac);
    });

    // Ribosomes & Vesicles (InstancedMesh)
    const riboMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.25,
        transparent: true,
        opacity: 1,
      }),
    );
    const riboGeo = trackGeo(new THREE.SphereGeometry(0.075, 10, 8));
    const riboCount = 16;
    const riboInst = new THREE.InstancedMesh(riboGeo, riboMat, riboCount);
    const riboColors = ['#F472B6', '#34D399', '#A78BFA', '#FDE047'];
    const tmpCol = new THREE.Color();
    for (let i = 0; i < riboCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / riboCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const dist = 1.9 + (i % 4) * 0.3;
      _pos.set(
        Math.sin(phi) * Math.cos(theta) * dist,
        Math.cos(phi) * dist * 0.84,
        Math.sin(phi) * Math.sin(theta) * dist,
      );
      const s = i % 3 === 0 ? 1.45 : 0.85;
      _scale.set(s, s, s);
      _quat.identity();
      _mat4.compose(_pos, _quat, _scale);
      riboInst.setMatrixAt(i, _mat4);
      tmpCol.set(riboColors[i % riboColors.length]);
      riboInst.setColorAt(i, tmpCol);
    }
    riboInst.instanceMatrix.needsUpdate = true;
    if (riboInst.instanceColor) riboInst.instanceColor.needsUpdate = true;
    cellGroup.add(riboInst);

    /* ==================== LEVEL 1: NUCLEUS + PORES ==================== */
    const nucShellMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#8B5CF6',
        emissive: '#6D28D9',
        emissiveIntensity: 0.14,
        roughness: 0.15,
        metalness: 0.06,
        clearcoat: 0.95,
        clearcoatRoughness: 0.14,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    );
    const nucShell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.36, 32, 22)), nucShellMat);
    nucShell.renderOrder = 3;
    nucleusGroup.add(nucShell);

    // Nuclear pores distributed on envelope
    const poreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#DDD6FE',
        emissive: '#7C3AED',
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.9,
      }),
    );
    const poreGeo = trackGeo(new THREE.TorusGeometry(0.065, 0.019, 8, 14));
    const poreCount = 16;
    const poreInst = new THREE.InstancedMesh(poreGeo, poreMat, poreCount);
    const zAxis = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < poreCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / poreCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      _pos.set(
        Math.sin(phi) * Math.cos(theta) * 1.35,
        Math.cos(phi) * 1.35,
        Math.sin(phi) * Math.sin(theta) * 1.35,
      );
      _dir.copy(_pos).normalize();
      _quat.setFromUnitVectors(zAxis, _dir);
      _scale.set(1, 1, 1);
      _mat4.compose(_pos, _quat, _scale);
      poreInst.setMatrixAt(i, _mat4);
    }
    poreInst.instanceMatrix.needsUpdate = true;
    nucleusGroup.add(poreInst);

    // Nucleolus inside nucleus
    const nucleolusMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#5B21B6',
        emissive: '#4C1D95',
        emissiveIntensity: 0.35,
        roughness: 0.3,
        transparent: true,
        opacity: 0.88,
      }),
    );
    const nucleolus = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.32, 18, 14)),
      nucleolusMat,
    );
    nucleolus.position.set(0.77, 0.35, -0.34);
    nucleusGroup.add(nucleolus);

    /* ==================== LEVEL 2: HERO CHROMOSOME ==================== */
    const heroChromMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#EC4899',
        roughness: 0.28,
        clearcoat: 0.65,
        transparent: true,
        opacity: 1,
      }),
    );
    const gBandMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#831843',
        roughness: 0.4,
        transparent: true,
        opacity: 0.85,
      }),
    );
    const centMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#38BDF8',
        roughness: 0.22,
        clearcoat: 0.8,
        transparent: true,
        opacity: 1,
      }),
    );
    const telomereMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#FFD23F',
        roughness: 0.2,
        clearcoat: 0.75,
        transparent: true,
        opacity: 1,
      }),
    );

    const heroChromosome = buildXChromosome(trackGeo, heroChromMat, gBandMat, centMat, telomereMat);
    // Scaled so it nests neatly inside the 1.36 radius nucleus
    heroChromosome.scale.setScalar(0.56);
    chromosomeGroup.add(heroChromosome);

    // DNA and Gene share one continuous helix.
    dnaGroup.scale.setScalar(0.32);
    const helixN = ORGANIZATION_DNA.length;
    const geneStart = (helixN - GENE_EXCERPT.length) / 2;
    const geneEnd = geneStart + GENE_EXCERPT.length;
    const totalH = 6.6;
    const stepY = totalH / (helixN - 1);
    const helixR = 1.15;
    const twistPerStep = B_DNA_TWIST;

    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    for (let i = 0; i < helixN; i++) {
      const y = totalH / 2 - i * stepY;
      const a = (i - helixN / 2) * twistPerStep;
      ptsA.push(new THREE.Vector3(Math.cos(a) * helixR, y, Math.sin(a) * helixR));
      ptsB.push(new THREE.Vector3(-Math.cos(a) * helixR, y, -Math.sin(a) * helixR));
    }

    // Split the material midway between base pairs. The highlighted section
    // stays on the backbone itself, even when viewed from the side.
    const geneColor = new THREE.Color('#22C58B');
    const capGeo = trackGeo(new THREE.SphereGeometry(0.11, 16, 12));
    function backbone(points: THREE.Vector3[], color: string) {
      const flank = trackMat(
        new THREE.MeshPhysicalMaterial({
          color,
          roughness: 0.3,
          clearcoat: 0.55,
          transparent: true,
        }),
      );
      const middle = trackMat(flank.clone());
      const curve = new THREE.CatmullRomCurve3(points);
      const steps = 8;
      const sides = 12;
      const tube = trackGeo(
        new THREE.TubeGeometry(curve, (helixN - 1) * steps, 0.11, sides, false),
      );
      const indicesPerPair = steps * sides * 6;
      const start = (geneStart - 0.5) * indicesPerPair;
      const end = (geneEnd - 0.5) * indicesPerPair;
      tube.addGroup(0, start, 0);
      tube.addGroup(start, end - start, 1);
      tube.addGroup(end, (helixN - 1) * indicesPerPair - end, 0);
      dnaGroup.add(new THREE.Mesh(tube, [flank, middle]));
      for (const point of [points[0], points[helixN - 1]]) {
        const cap = new THREE.Mesh(capGeo, flank);
        cap.position.copy(point);
        dnaGroup.add(cap);
      }
      return { flank, middle };
    }
    const rails = [backbone(ptsA, '#7C5CFF'), backbone(ptsB, '#FB923C')];

    const flankBaseMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.32,
        clearcoat: 0.4,
        transparent: true,
        opacity: 1,
      }),
    );
    const geneBaseMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.22,
        clearcoat: 0.65,
        transparent: true,
        opacity: 1,
      }),
    );
    const hBondMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#E0F2FE',
        emissive: '#38BDF8',
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 1,
      }),
    );

    const halfRungGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.72, 4, 10));
    const hBondDotGeo = trackGeo(new THREE.SphereGeometry(0.045, 12, 8));
    const flankCount = ORGANIZATION_DNA.length - GENE_EXCERPT.length;
    const flankInst = new THREE.InstancedMesh(halfRungGeo, flankBaseMat, flankCount * 2);
    const geneInst = new THREE.InstancedMesh(halfRungGeo, geneBaseMat, GENE_EXCERPT.length * 2);
    const bondCount = (sequence: readonly DnaBase[]) =>
      sequence.reduce((sum, base) => sum + DNA_BASE_INFO[base].hBonds, 0);
    const middleBonds = bondCount(GENE_EXCERPT);
    const flankBondMat = trackMat(hBondMat.clone());
    const geneBonds = new THREE.InstancedMesh(hBondDotGeo, hBondMat, middleBonds);
    const flankBonds = new THREE.InstancedMesh(
      hBondDotGeo,
      flankBondMat,
      bondCount(ORGANIZATION_DNA) - middleBonds,
    );
    let geneBondIndex = 0;
    let flankBondIndex = 0;
    let fIdx = 0;
    let gIdx = 0;

    for (let i = 0; i < helixN; i++) {
      const b1 = ORGANIZATION_DNA[i];
      const b2 = DNA_BASE_INFO[b1].pair;
      const isGene = i >= geneStart && i < geneEnd;
      const pA = ptsA[i];
      const pB = ptsB[i];
      _mid.addVectors(pA, pB).multiplyScalar(0.5);

      // One marker per hydrogen bond, consistent with the anatomy model.
      const count = DNA_BASE_INFO[b1].hBonds;
      _scale.set(1, 1, 1);
      _quat.identity();
      for (let j = 0; j < count; j++) {
        _pos.copy(_mid);
        _pos.y += (j - (count - 1) / 2) * 0.108;
        _mat4.compose(_pos, _quat, _scale);
        if (isGene) geneBonds.setMatrixAt(geneBondIndex++, _mat4);
        else flankBonds.setMatrixAt(flankBondIndex++, _mat4);
      }

      [
        [b1, pA],
        [b2, pB],
      ].forEach(([base, pt]) => {
        const letter = base as DnaBase;
        const outer = pt as THREE.Vector3;
        _pos.lerpVectors(outer, _mid, 0.45);
        _dir.subVectors(_mid, outer).normalize();
        _quat.setFromUnitVectors(_up, _dir);
        _scale.set(1, 1, 1);
        _mat4.compose(_pos, _quat, _scale);
        tmpCol.set(DNA_BASE_INFO[letter].color);

        if (isGene) {
          geneInst.setMatrixAt(gIdx, _mat4);
          geneInst.setColorAt(gIdx, tmpCol);
          gIdx++;
        } else {
          flankInst.setMatrixAt(fIdx, _mat4);
          flankInst.setColorAt(fIdx, tmpCol);
          fIdx++;
        }
      });
    }

    dnaGroup.add(flankInst, geneInst, flankBonds, geneBonds);

    /* ==================== TRANSITION & CAMERA STATE ==================== */
    const CAM_PRESETS: {
      pos: [number, number, number];
      target: [number, number, number];
      minD: number;
      maxD: number;
    }[] = [
      // 0: Cell with organelles
      { pos: [0.4, 0.7, 12.95], target: [0, 0, 0], minD: 5.5, maxD: 15 },
      // 1: Nucleus vault
      { pos: [0.2, 0.3, 4.85], target: [0, 0, 0], minD: 2.2, maxD: 7.0 },
      // 2: Chromosome X
      { pos: [0.42, 0.14, 2.88], target: [0, 0, 0], minD: 1.4, maxD: 4.8 },
      // 3: DNA double helix
      { pos: [0, 0, 3.72], target: [0, 0, 0], minD: 1.5, maxD: 5.2 },
      // 4: Centered gene excerpt
      { pos: [0, 0, 2.88], target: [0, 0, 0], minD: 1.1, maxD: 3.8 },
    ];

    const targetOpacities = { cell: 1, nuc: 0.9, chrom: 0.9, dna: 0, gene: 0 };
    const curOpacities = { ...targetOpacities };
    const startPosition = new THREE.Vector3();
    const startTarget = new THREE.Vector3();
    let transitionStart = 0;
    let finishCameraMove = () => {};
    let camTransitioning = false;
    let opacityTransitioning = false;
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let rotY = 0;
    let rotGoalY: number | null = null;

    function applyOpacityState() {
      cellMembraneMat.opacity = 0.19 * curOpacities.cell;

      mitoBodyMat.opacity = 0.64 * curOpacities.cell;
      mitoBandMat.opacity = curOpacities.cell;
      erMat.opacity = curOpacities.cell;
      golgiMat.opacity = curOpacities.cell;
      riboMat.opacity = curOpacities.cell;
      cellGroup.visible = curOpacities.cell > 0.02;

      nucShellMat.opacity = 0.38 * curOpacities.nuc;
      poreMat.opacity = 0.92 * curOpacities.nuc;
      nucleolusMat.opacity = 0.88 * curOpacities.nuc;
      nucleusGroup.visible = curOpacities.nuc > 0.02;

      heroChromMat.opacity = curOpacities.chrom;
      gBandMat.opacity = 0.85 * curOpacities.chrom;
      centMat.opacity = curOpacities.chrom;
      telomereMat.opacity = curOpacities.chrom;
      chromosomeGroup.visible = curOpacities.chrom > 0.02;

      const { dna, gene } = curOpacities;
      const flankOpacity = dna * (1 - 0.76 * gene);
      dnaGroup.visible = dna > 0.02;
      for (const { flank, middle } of rails) {
        middle.color.copy(flank.color).lerp(geneColor, gene);
        middle.opacity = dna;
        flank.opacity = flankOpacity;
      }
      flankBaseMat.opacity = flankBondMat.opacity = flankOpacity;
      geneBaseMat.opacity = hBondMat.opacity = dna;
    }

    function setZoomTargets(level: number, instant = false) {
      const idx = Math.max(0, Math.min(4, level));
      const p = CAM_PRESETS[idx];
      _camGoalPos.set(p.pos[0], p.pos[1], p.pos[2]);
      _camGoalTarget.set(p.target[0], p.target[1], p.target[2]);
      // Allow the camera to cross preset limits without jumping at the first frame.
      const distance = camera.position.distanceTo(controls.target);
      controls.minDistance = Math.min(distance, p.minD);
      controls.maxDistance = Math.max(distance, p.maxD);
      const restoreLimits = () => {
        controls.minDistance = p.minD;
        controls.maxDistance = p.maxD;
      };
      finishCameraMove = restoreLimits;

      targetOpacities.cell = idx === 0 ? 1 : 0;
      targetOpacities.nuc = idx <= 1 ? 1 : 0;
      targetOpacities.chrom = idx <= 2 ? 1 : 0;
      targetOpacities.dna = idx >= 3 ? 1 : 0;
      targetOpacities.gene = idx === 4 ? 1 : 0;

      const showcaseY = Math.round(rotY / (Math.PI * 2)) * Math.PI * 2 + 0.15;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (instant || reduced) {
        restoreLimits();
        camera.position.copy(_camGoalPos);
        controls.target.copy(_camGoalTarget);
        rotY = showcaseY;
        rootGroup.rotation.y = rotY;
        rotGoalY = null;
        Object.assign(curOpacities, targetOpacities);
        applyOpacityState();
        camTransitioning = false;
        opacityTransitioning = false;
      } else {
        rotGoalY = showcaseY;
        startPosition.copy(camera.position);
        startTarget.copy(controls.target);
        transitionStart = performance.now();
        camTransitioning = true;
        opacityTransitioning = true;
      }
      requestRender();
    }

    function needsContinuous(): boolean {
      if (document.hidden) return false;
      const spinning = !propsRef.current.paused;
      return camTransitioning || opacityTransitioning || rotGoalY !== null || spinning;
    }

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

    function renderStep() {
      if (disposed) return;
      renderDirty = false;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (opacityTransitioning) {
        let moving = false;
        (['cell', 'nuc', 'chrom', 'dna', 'gene'] as const).forEach((k) => {
          const next = THREE.MathUtils.damp(curOpacities[k], targetOpacities[k], 7, dt);
          if (Math.abs(next - targetOpacities[k]) < 0.01) {
            curOpacities[k] = targetOpacities[k];
          } else {
            curOpacities[k] = next;
            moving = true;
          }
        });
        opacityTransitioning = moving;
        applyOpacityState();
      }

      if (camTransitioning) {
        const t = Math.min(1, (now - transitionStart) / 720);
        const eased = t * t * (3 - 2 * t);
        camera.position.lerpVectors(startPosition, _camGoalPos, eased);
        controls.target.lerpVectors(startTarget, _camGoalTarget, eased);
        camTransitioning = t < 1;
        if (!camTransitioning) finishCameraMove();
      }

      if (rotGoalY !== null) {
        const rotK = 1 - Math.exp(-7 * dt);
        rotY = THREE.MathUtils.lerp(rotY, rotGoalY, rotK);
        if (Math.abs(rotGoalY - rotY) < 0.015) {
          rotY = rotGoalY;
          rotGoalY = null;
        }
        rootGroup.rotation.y = rotY;
      } else if (!propsRef.current.paused) {
        rotY += dt * 0.22;
        rootGroup.rotation.y = rotY;
      }

      controls.update();
      renderer.render(scene, camera);

      const done = () => {
        renderBusy = false;
        if (disposed) return;
        if (renderDirty || needsContinuous()) {
          requestRender();
        }
      };

      if (isSoftwareGl) afterDraw(done);
      else done();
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

    requestRenderRef.current = requestRender;
    applyZoomRef.current = setZoomTargets;

    controls.addEventListener('start', () => {
      finishCameraMove();
      camTransitioning = false;
      rotGoalY = null;
    });
    controls.addEventListener('change', requestRender);

    const onVisibility = () => {
      if (!document.hidden && !disposed) {
        lastTime = performance.now();
        requestRender();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onContextLostEvent = (e: Event) => {
      e.preventDefault();
      propsRef.current.onContextLost();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLostEvent);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(240, Math.round(entry.contentRect.width));
      const h = Math.max(1, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      fitWidth();
      resizeBuffer(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    setZoomTargets(propsRef.current.zoomLevel, true);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLostEvent);
      controls.dispose();
      [riboInst, poreInst, flankInst, geneInst, flankBonds, geneBonds].forEach((inst) =>
        inst.dispose(),
      );
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      envTarget.dispose();
      renderer.dispose();
    };
  }, [maxDpr]);

  return (
    <div
      ref={mountRef}
      data-testid="cell-3d-viewport"
      className="w-full h-full relative select-none"
      aria-label="Interactive 3D cell to gene zoom simulation"
    />
  );
};
