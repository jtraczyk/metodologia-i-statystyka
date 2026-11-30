/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PointDiagnostic, RegressionAnalysis, RegressionConfig } from '../types';
import { formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import { RotateCcw, Trash2, MousePointerClick } from 'lucide-react';

interface RegressionScene3DProps {
  config: RegressionConfig;
  analysis: RegressionAnalysis;
  onAddCustomPoint: (x1: number, x2: number, y: number) => void;
  onRemoveCustomPoint: (id: string) => void;
}

const BOX_SIZE = 7;
const HALF_BOX = BOX_SIZE / 2;

function toWorld(val: number): number {
  return ((val - 50) / 100) * BOX_SIZE;
}

function toData(worldVal: number): number {
  return Math.max(0, Math.min(100, (worldVal / BOX_SIZE) * 100 + 50));
}

type CameraPreset = 'iso' | 'frontX1' | 'sideX2' | 'top';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; label: string }> = {
  iso: { pos: [8.6, 5.8, 9.2], label: 'Widok 3D' },
  frontX1: { pos: [0, 0.8, 12.2], label: 'Oś X₁–Y' },
  sideX2: { pos: [12.2, 0.8, 0], label: 'Oś X₂–Y' },
  top: { pos: [0.01, 13.0, 0.01], label: 'Z góry (X₁–X₂)' },
};

const _vecProj = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export const RegressionScene3D: React.FC<RegressionScene3DProps> = ({
  config,
  analysis,
  onAddCustomPoint,
  onRemoveCustomPoint,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  const labelX1Ref = useRef<HTMLDivElement>(null);
  const labelX2Ref = useRef<HTMLDivElement>(null);
  const labelYRef = useRef<HTMLDivElement>(null);

  const [hoveredDiag, setHoveredDiag] = useState<PointDiagnostic | null>(null);
  const [selectedDiag, setSelectedDiag] = useState<PointDiagnostic | null>(null);
  const [webglError, setWebglError] = useState(false);

  // Refs synced with latest props/callbacks to prevent WebGL teardown on state changes
  const propsRef = useRef({
    config,
    analysis,
    onAddCustomPoint,
  });
  propsRef.current = { config, analysis, onAddCustomPoint };

  const sceneRefs = useRef<{
    renderer?: THREE.WebGLRenderer;
    scene?: THREE.Scene;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    pointsMesh?: THREE.InstancedMesh;
    haloMesh?: THREE.InstancedMesh;
    floorPlane?: THREE.Mesh;
    dynamicGroup?: THREE.Group;
    requestRender?: () => void;
    cameraTargetPos?: THREE.Vector3 | null;
    isSoftwareGl?: boolean;
  }>({});

  const animDataRef = useRef<{
    b0: number;
    b1: number;
    b2: number;
    targetB0: number;
    targetB1: number;
    targetB2: number;
    coords: Map<string, { x1: number; x2: number; y: number }>;
    targetCoords: Map<string, { x1: number; x2: number; y: number }>;
    prevRandomOrder: { x1: number; x2: number; y: number }[];
    initialized: boolean;
    animating: boolean;
  }>({
    b0: 0,
    b1: 0,
    b2: 0,
    targetB0: 0,
    targetB1: 0,
    targetB2: 0,
    coords: new Map(),
    targetCoords: new Map(),
    prevRandomOrder: [],
    initialized: false,
    animating: false,
  });

  const syncAnimationTargets = (snap: boolean) => {
    const curAnalysis = propsRef.current.analysis;
    const diags = curAnalysis.diagnostics;
    const m2 = curAnalysis.model2;
    const targetB0 = m2.interceptB0;
    const targetB1 = m2.predictors[0]?.b ?? 0;
    const targetB2 = m2.predictors[1]?.b ?? 0;

    const anim = animDataRef.current;
    const nextTargetCoords = new Map<string, { x1: number; x2: number; y: number }>();
    const nextWorkingCoords = new Map<string, { x1: number; x2: number; y: number }>();

    if (!anim.initialized || snap) {
      for (const d of diags) {
        const pt = { x1: d.x1, x2: d.x2, y: d.y };
        nextTargetCoords.set(d.id, pt);
        nextWorkingCoords.set(d.id, { ...pt });
      }
      anim.b0 = targetB0;
      anim.b1 = targetB1;
      anim.b2 = targetB2;
      anim.targetB0 = targetB0;
      anim.targetB1 = targetB1;
      anim.targetB2 = targetB2;
      anim.coords = nextWorkingCoords;
      anim.targetCoords = nextTargetCoords;
      anim.prevRandomOrder = diags
        .filter((d) => !d.isCustom)
        .map((d) => ({ x1: d.x1, x2: d.x2, y: d.y }));
      anim.initialized = true;
      anim.animating = false;
      return;
    }

    let rndIdx = 0;
    let maxPtDiff = 0;
    for (const d of diags) {
      const targetPt = { x1: d.x1, x2: d.x2, y: d.y };
      nextTargetCoords.set(d.id, targetPt);

      const existing = anim.coords.get(d.id);
      let startPt: { x1: number; x2: number; y: number };
      if (existing) {
        startPt = { ...existing };
      } else if (!d.isCustom && rndIdx < anim.prevRandomOrder.length) {
        startPt = { ...anim.prevRandomOrder[rndIdx] };
      } else {
        startPt = { ...targetPt };
      }
      nextWorkingCoords.set(d.id, startPt);

      const diff =
        Math.abs(targetPt.x1 - startPt.x1) +
        Math.abs(targetPt.x2 - startPt.x2) +
        Math.abs(targetPt.y - startPt.y);
      if (diff > maxPtDiff) maxPtDiff = diff;
      if (!d.isCustom) rndIdx++;
    }

    anim.targetB0 = targetB0;
    anim.targetB1 = targetB1;
    anim.targetB2 = targetB2;
    anim.coords = nextWorkingCoords;
    anim.targetCoords = nextTargetCoords;
    anim.prevRandomOrder = diags
      .filter((d) => !d.isCustom)
      .map((d) => ({ x1: d.x1, x2: d.x2, y: d.y }));

    const planeDiff =
      Math.abs(targetB0 - anim.b0) +
      Math.abs(targetB1 - anim.b1) * 40 +
      Math.abs(targetB2 - anim.b2) * 40;
    anim.animating = planeDiff >= 0.01 || maxPtDiff >= 0.03;
  };

  // Rebuild 3D data geometry (points, plane, residuals) without recreating WebGL context
  const rebuildDataScene = (triggerRender = true) => {
    const { dynamicGroup, requestRender } = sceneRefs.current;
    if (!dynamicGroup) return;

    // Dispose previous dynamic children
    while (dynamicGroup.children.length > 0) {
      const child = dynamicGroup.children[0];
      dynamicGroup.remove(child);
      if ((child as THREE.Mesh).geometry) {
        (child as THREE.Mesh).geometry.dispose();
      }
      const mat = (child as THREE.Mesh).material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    }

    const { config: curConfig, analysis: curAnalysis } = propsRef.current;
    const diags = curAnalysis.diagnostics;
    const count = diags.length;
    const anim = animDataRef.current;

    // 1. Instanced data spheres
    if (count > 0) {
      const sphereGeo = new THREE.SphereGeometry(0.15, 20, 16);
      const sphereMat = new THREE.MeshStandardMaterial({
        roughness: 0.35,
        metalness: 0.08,
      });
      const instMesh = new THREE.InstancedMesh(sphereGeo, sphereMat, count);
      instMesh.frustumCulled = false;

      const haloPositions: { x1: number; x2: number; y: number }[] = [];

      for (let i = 0; i < count; i++) {
        const d = diags[i];
        const pos = anim.coords.get(d.id) ?? d;
        const isHigh = curConfig.highlightInfluential && d.isInfluential;
        const scale = d.isCustom ? 1.38 : isHigh ? 1.35 : 1.0;

        _dummy.position.set(toWorld(pos.x1), toWorld(pos.y), toWorld(pos.x2));
        _dummy.scale.setScalar(scale);
        _dummy.updateMatrix();
        instMesh.setMatrixAt(i, _dummy.matrix);

        if (d.isCustom) {
          _color.setHex(0xe28b1f);
        } else if (isHigh) {
          _color.setHex(0xdc2626);
        } else {
          _color.setHex(0x344b57);
        }
        instMesh.setColorAt(i, _color);

        if (isHigh) {
          haloPositions.push({ x1: pos.x1, x2: pos.x2, y: pos.y });
        }
      }

      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
      instMesh.computeBoundingSphere();
      dynamicGroup.add(instMesh);
      sceneRefs.current.pointsMesh = instMesh;

      // Influential point highlight rings
      if (haloPositions.length > 0) {
        const ringGeo = new THREE.SphereGeometry(0.27, 16, 12);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xdc2626,
          wireframe: true,
          transparent: true,
          opacity: 0.55,
        });
        const haloMesh = new THREE.InstancedMesh(ringGeo, ringMat, haloPositions.length);
        haloMesh.frustumCulled = false;
        haloPositions.forEach((pos, idx) => {
          _dummy.position.set(toWorld(pos.x1), toWorld(pos.y), toWorld(pos.x2));
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          haloMesh.setMatrixAt(idx, _dummy.matrix);
        });
        haloMesh.instanceMatrix.needsUpdate = true;
        haloMesh.computeBoundingSphere();
        dynamicGroup.add(haloMesh);
        sceneRefs.current.haloMesh = haloMesh;
      } else {
        sceneRefs.current.haloMesh = undefined;
      }
    } else {
      sceneRefs.current.pointsMesh = undefined;
      sceneRefs.current.haloMesh = undefined;
    }

    // 2. OLS Regression Plane (strictly flat plane clipped geometrically against Y in [0, 100])
    const m2 = curAnalysis.model2;
    const b0 = anim.initialized ? anim.b0 : m2.interceptB0;
    const b1 = anim.initialized ? anim.b1 : (m2.predictors[0]?.b ?? 0);
    const b2 = anim.initialized ? anim.b2 : (m2.predictors[1]?.b ?? 0);

    if (curConfig.showPlane) {
      interface PlanePt {
        x1: number;
        x2: number;
        y: number;
      }

      const evalY = (x1: number, x2: number) => b0 + b1 * x1 + b2 * x2;

      const clipPolyY = (
        poly: PlanePt[],
        isInside: (y: number) => boolean,
        yBound: number
      ): PlanePt[] => {
        if (poly.length === 0) return [];
        const out: PlanePt[] = [];
        const intersect = (a: PlanePt, b: PlanePt): PlanePt => {
          const dy = b.y - a.y;
          const t = Math.abs(dy) < 1e-9 ? 0.5 : (yBound - a.y) / dy;
          return {
            x1: a.x1 + t * (b.x1 - a.x1),
            x2: a.x2 + t * (b.x2 - a.x2),
            y: yBound,
          };
        };

        for (let i = 0; i < poly.length; i++) {
          const curr = poly[i];
          const prev = poly[(i + poly.length - 1) % poly.length];
          const currIn = isInside(curr.y);
          const prevIn = isInside(prev.y);
          if (currIn) {
            if (!prevIn) out.push(intersect(prev, curr));
            out.push(curr);
          } else if (prevIn) {
            out.push(intersect(prev, curr));
          }
        }
        return out;
      };

      const clipSegY = (a: PlanePt, b: PlanePt): [PlanePt, PlanePt] | null => {
        let t0 = 0;
        let t1 = 1;
        const dy = b.y - a.y;
        if (Math.abs(dy) < 1e-9) {
          if (a.y < 0 || a.y > 100) return null;
        } else {
          const tLow = (0 - a.y) / dy;
          const tHigh = (100 - a.y) / dy;
          t0 = Math.max(t0, Math.min(tLow, tHigh));
          t1 = Math.min(t1, Math.max(tLow, tHigh));
          if (t0 > t1) return null;
        }
        return [
          { x1: a.x1 + t0 * (b.x1 - a.x1), x2: a.x2 + t0 * (b.x2 - a.x2), y: a.y + t0 * dy },
          { x1: a.x1 + t1 * (b.x1 - a.x1), x2: a.x2 + t1 * (b.x2 - a.x2), y: a.y + t1 * dy },
        ];
      };

      const baseQuad: PlanePt[] = [
        { x1: 0, x2: 0, y: evalY(0, 0) },
        { x1: 0, x2: 100, y: evalY(0, 100) },
        { x1: 100, x2: 100, y: evalY(100, 100) },
        { x1: 100, x2: 0, y: evalY(100, 0) },
      ];

      let clippedPoly = clipPolyY(baseQuad, (y) => y >= 0, 0);
      clippedPoly = clipPolyY(clippedPoly, (y) => y <= 100, 100);

      if (clippedPoly.length >= 3) {
        const triCount = clippedPoly.length - 2;
        const planeVerts = new Float32Array(triCount * 9);
        const p0 = clippedPoly[0];
        for (let i = 0; i < triCount; i++) {
          const pA = clippedPoly[i + 1];
          const pB = clippedPoly[i + 2];
          const off = i * 9;
          planeVerts[off] = toWorld(p0.x1);
          planeVerts[off + 1] = toWorld(p0.y);
          planeVerts[off + 2] = toWorld(p0.x2);

          planeVerts[off + 3] = toWorld(pA.x1);
          planeVerts[off + 4] = toWorld(pA.y);
          planeVerts[off + 5] = toWorld(pA.x2);

          planeVerts[off + 6] = toWorld(pB.x1);
          planeVerts[off + 7] = toWorld(pB.y);
          planeVerts[off + 8] = toWorld(pB.x2);
        }

        const planeGeo = new THREE.BufferGeometry();
        planeGeo.setAttribute('position', new THREE.BufferAttribute(planeVerts, 3));
        planeGeo.computeVertexNormals();

        const planeMat = new THREE.MeshPhysicalMaterial({
          color: 0x2a7b6f,
          transparent: true,
          opacity: 0.34,
          roughness: 0.3,
          metalness: 0.05,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const planeMesh = new THREE.Mesh(planeGeo, planeMat);
        planeMesh.renderOrder = 2;
        dynamicGroup.add(planeMesh);

        // Clipped grid lines + clipped boundary border for crisp depth perception
        const segVerts: number[] = [];
        const pushSeg = (a: PlanePt, b: PlanePt) => {
          segVerts.push(
            toWorld(a.x1),
            toWorld(a.y),
            toWorld(a.x2),
            toWorld(b.x1),
            toWorld(b.y),
            toWorld(b.x2)
          );
        };

        // Clipped outer polygon edges
        for (let i = 0; i < clippedPoly.length; i++) {
          pushSeg(clippedPoly[i], clippedPoly[(i + 1) % clippedPoly.length]);
        }

        // Interior grid lines matching [12.5 .. 87.5] clipped to [0, 100] Y
        for (const g of [12.5, 25, 37.5, 50, 62.5, 75, 87.5]) {
          const s1 = clipSegY({ x1: g, x2: 0, y: evalY(g, 0) }, { x1: g, x2: 100, y: evalY(g, 100) });
          if (s1) pushSeg(s1[0], s1[1]);
          const s2 = clipSegY({ x1: 0, x2: g, y: evalY(0, g) }, { x1: 100, x2: g, y: evalY(100, g) });
          if (s2) pushSeg(s2[0], s2[1]);
        }

        if (segVerts.length > 0) {
          const wireGeo = new THREE.BufferGeometry();
          wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(segVerts, 3));
          const wireMat = new THREE.LineBasicMaterial({
            color: 0x1f5e54,
            transparent: true,
            opacity: 0.42,
          });
          const wireLines = new THREE.LineSegments(wireGeo, wireMat);
          wireLines.renderOrder = 3;
          dynamicGroup.add(wireLines);
        }
      }
    }

    // 3. Vertical residual drop lines
    if (curConfig.showResiduals && count > 0) {
      const resPositions = new Float32Array(count * 6);
      const resColors = new Float32Array(count * 6);

      for (let i = 0; i < count; i++) {
        const d = diags[i];
        const pos = anim.coords.get(d.id) ?? d;
        const animYHat = b0 + b1 * pos.x1 + b2 * pos.x2;
        const wx = toWorld(pos.x1);
        const wz = toWorld(pos.x2);
        const wy = toWorld(pos.y);
        const wyHat = toWorld(Math.max(0, Math.min(100, animYHat)));

        resPositions[i * 6] = wx;
        resPositions[i * 6 + 1] = wy;
        resPositions[i * 6 + 2] = wz;
        resPositions[i * 6 + 3] = wx;
        resPositions[i * 6 + 4] = wyHat;
        resPositions[i * 6 + 5] = wz;

        const isHigh = curConfig.highlightInfluential && d.isInfluential;
        if (isHigh) {
          _color.setHex(0xdc2626);
        } else if (d.isCustom) {
          _color.setHex(0xe28b1f);
        } else {
          _color.setHex(0x64748b);
        }

        resColors[i * 6] = _color.r;
        resColors[i * 6 + 1] = _color.g;
        resColors[i * 6 + 2] = _color.b;
        resColors[i * 6 + 3] = _color.r;
        resColors[i * 6 + 4] = _color.g;
        resColors[i * 6 + 5] = _color.b;
      }

      const resGeo = new THREE.BufferGeometry();
      resGeo.setAttribute('position', new THREE.BufferAttribute(resPositions, 3));
      resGeo.setAttribute('color', new THREE.BufferAttribute(resColors, 3));

      const resMat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
      });
      const resLines = new THREE.LineSegments(resGeo, resMat);
      dynamicGroup.add(resLines);
    }

    if (triggerRender) {
      requestRender?.();
    }
  };

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(300, mountEl.clientWidth);
    const height = Math.max(300, mountEl.clientHeight);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.iso.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 5.5;
    controls.maxDistance = 24;
    controls.target.set(0, 0, 0);
    controls.update();

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0xcbd5e1, 0.9);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.35);
    keyLight.position.set(8, 12, 9);
    scene.add(keyLight);

    // Static Coordinate Cage [0, 100]^3 -> [-3.5, +3.5]^3
    const cageGroup = new THREE.Group();

    const floorGrid = new THREE.GridHelper(BOX_SIZE, 5, 0x94a3b8, 0xdbe3e8);
    floorGrid.position.y = -HALF_BOX;
    cageGroup.add(floorGrid);

    const floorGeo = new THREE.PlaneGeometry(BOX_SIZE, BOX_SIZE);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshBasicMaterial({
      color: 0xeef2f6,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -HALF_BOX - 0.01;
    cageGroup.add(floorMesh);

    const boxGeo = new THREE.BoxGeometry(BOX_SIZE, BOX_SIZE, BOX_SIZE);
    const boxEdges = new THREE.EdgesGeometry(boxGeo);
    const boxLines = new THREE.LineSegments(
      boxEdges,
      new THREE.LineBasicMaterial({ color: 0xcfd8dd, transparent: true, opacity: 0.7 })
    );
    cageGroup.add(boxLines);

    // Highlighted primary axes originating at (0, 0, 0) data = (-HALF_BOX, -HALF_BOX, -HALF_BOX)
    const addAxisLine = (end: [number, number, number], hex: number) => {
      const pts = [
        new THREE.Vector3(-HALF_BOX, -HALF_BOX, -HALF_BOX),
        new THREE.Vector3(end[0], end[1], end[2]),
      ];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: hex });
      cageGroup.add(new THREE.Line(geo, mat));
    };
    addAxisLine([HALF_BOX, -HALF_BOX, -HALF_BOX], 0x344b57); // X1
    addAxisLine([-HALF_BOX, -HALF_BOX, HALF_BOX], 0x2a7b6f); // X2
    addAxisLine([-HALF_BOX, HALF_BOX, -HALF_BOX], 0xe28b1f); // Y

    scene.add(cageGroup);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      controls,
      floorPlane: floorMesh,
      dynamicGroup,
      cameraTargetPos: null,
      isSoftwareGl,
    };

    const updateDomAxisLabels = () => {
      const w = mountEl.clientWidth;
      const h = mountEl.clientHeight;
      const projectToDom = (wx: number, wy: number, wz: number, el: HTMLDivElement | null) => {
        if (!el) return;
        _vecProj.set(wx, wy, wz).project(camera);
        if (_vecProj.z > 1) {
          el.style.opacity = '0';
          return;
        }
        const sx = ((_vecProj.x + 1) / 2) * w;
        const sy = ((-_vecProj.y + 1) / 2) * h;
        el.style.opacity = '1';
        el.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
      };

      projectToDom(0, -HALF_BOX - 0.55, -HALF_BOX - 0.35, labelX1Ref.current);
      projectToDom(-HALF_BOX - 0.45, -HALF_BOX - 0.55, 0, labelX2Ref.current);
      projectToDom(-HALF_BOX - 0.45, HALF_BOX + 0.35, -HALF_BOX - 0.2, labelYRef.current);
    };

    // On-demand render loop with software-WebGL pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 50);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 45);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        const now = performance.now();
        const delta = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        let animating = false;
        const anim = animDataRef.current;
        if (anim.animating) {
          if (isSoftwareGl) {
            syncAnimationTargets(true);
            rebuildDataScene(false);
          } else {
            const LAMBDA = 7.5;
            anim.b0 = THREE.MathUtils.damp(anim.b0, anim.targetB0, LAMBDA, delta);
            anim.b1 = THREE.MathUtils.damp(anim.b1, anim.targetB1, LAMBDA, delta);
            anim.b2 = THREE.MathUtils.damp(anim.b2, anim.targetB2, LAMBDA, delta);

            let maxPtDiff = 0;
            anim.coords.forEach((curPt, id) => {
              const targetPt = anim.targetCoords.get(id);
              if (!targetPt) return;
              curPt.x1 = THREE.MathUtils.damp(curPt.x1, targetPt.x1, LAMBDA, delta);
              curPt.x2 = THREE.MathUtils.damp(curPt.x2, targetPt.x2, LAMBDA, delta);
              curPt.y = THREE.MathUtils.damp(curPt.y, targetPt.y, LAMBDA, delta);
              const diff =
                Math.abs(targetPt.x1 - curPt.x1) +
                Math.abs(targetPt.x2 - curPt.x2) +
                Math.abs(targetPt.y - curPt.y);
              if (diff > maxPtDiff) maxPtDiff = diff;
            });

            const planeDiff =
              Math.abs(anim.targetB0 - anim.b0) +
              Math.abs(anim.targetB1 - anim.b1) * 40 +
              Math.abs(anim.targetB2 - anim.b2) * 40;

            if (planeDiff < 0.01 && maxPtDiff < 0.03) {
              syncAnimationTargets(true);
            } else {
              animating = true;
            }
            rebuildDataScene(false);
          }
        }

        const targetPos = sceneRefs.current.cameraTargetPos;
        if (targetPos) {
          if (isSoftwareGl) {
            camera.position.copy(targetPos);
            sceneRefs.current.cameraTargetPos = null;
          } else {
            camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.x, 7, delta);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.y, 7, delta);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.z, 7, delta);
            if (camera.position.distanceTo(targetPos) < 0.04) {
              camera.position.copy(targetPos);
              sceneRefs.current.cameraTargetPos = null;
            } else {
              animating = true;
            }
          }
        }

        const controlsChanged = controls.update();
        renderer.render(scene, camera);
        updateDomAxisLabels();

        const done = () => {
          renderBusy = false;
          if (renderDirty || animating || (!isSoftwareGl && controlsChanged)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    sceneRefs.current.requestRender = requestRender;

    const handleControlStart = () => {
      sceneRefs.current.cameraTargetPos = null;
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    // Pointer interaction: hover tooltip & click-to-add on floor
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;
    let lastHoverTime = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;

      const pointsMesh = sceneRefs.current.pointsMesh;
      if (!pointsMesh) return;
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(pointsMesh, false);
      if (hits.length > 0 && hits[0].instanceId !== undefined) {
        const diag = propsRef.current.analysis.diagnostics[hits[0].instanceId];
        setHoveredDiag(diag || null);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredDiag(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (dist > 5) return; // Dragged to orbit camera

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      const pointsMesh = sceneRefs.current.pointsMesh;
      if (pointsMesh) {
        const pointHits = raycaster.intersectObject(pointsMesh, false);
        if (pointHits.length > 0 && pointHits[0].instanceId !== undefined) {
          const diag = propsRef.current.analysis.diagnostics[pointHits[0].instanceId];
          if (diag) {
            setSelectedDiag(diag);
            return;
          }
        }
      }

      setSelectedDiag(null);

      // Floor hit -> add custom 3D observation at (x1, x2, customPointY)
      const floorHits = raycaster.intersectObject(floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const x1 = Math.round(toData(pt.x) * 10) / 10;
        const x2 = Math.round(toData(pt.z) * 10) / 10;
        const y = propsRef.current.config.customPointY;
        propsRef.current.onAddCustomPoint(x1, x2, y);
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
      requestRender();
    };

    const domEl = renderer.domElement;
    domEl.style.cursor = 'grab';
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('webglcontextlost', handleContextLost);
    domEl.addEventListener('webglcontextrestored', handleContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      if (!mountEl || disposed) return;
      const nw = Math.max(300, mountEl.clientWidth);
      const nh = Math.max(300, mountEl.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    });
    resizeObserver.observe(mountEl);

    syncAnimationTargets(true);
    rebuildDataScene(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('webglcontextlost', handleContextLost);
      domEl.removeEventListener('webglcontextrestored', handleContextRestored);

      boxGeo.dispose();
      boxEdges.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  // Re-build points, plane, residuals whenever data/config changes
  useEffect(() => {
    syncAnimationTargets(Boolean(sceneRefs.current.isSoftwareGl));
    rebuildDataScene(true);
  }, [
    analysis,
    config.showPlane,
    config.showResiduals,
    config.highlightInfluential,
  ]);

  const handleSetCameraPreset = (preset: CameraPreset) => {
    const coords = CAMERA_PRESETS[preset].pos;
    sceneRefs.current.cameraTargetPos = new THREE.Vector3(coords[0], coords[1], coords[2]);
    sceneRefs.current.controls?.target.set(0, 0, 0);
    sceneRefs.current.requestRender?.();
  };

  return (
    <div ref={containerRef} className="relative rounded-xl bg-[#fafbfc] border border-[#cfd8dd] overflow-hidden flex flex-col">
      {/* Header Bar */}
      <div className="px-3.5 py-2 border-b border-[#dfe5e8] bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#344b57]">
            Przestrzeń regresji 3D: <MathFormula math="Y \sim X_1 + X_2" />
          </span>
          <span className="text-[11px] text-[#6d7b83] hidden sm:inline">
            · Przeciągnij, aby obracać · Scroll, aby przybliżyć
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5a6c77]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#344b57] inline-block" />
            Próba ({analysis.nRandom})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#e28b1f] inline-block" />
            Własne ({analysis.nCustom})
          </span>
          {config.highlightInfluential && (
            <span className="flex items-center gap-1.5 text-[#b91c1c]">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-[#dc2626] inline-block" />
              Cook’s D &gt; {formatNum(analysis.cooksThreshold, 2)}
            </span>
          )}
        </div>
      </div>

      {/* 3D WebGL Viewport */}
      <div className="relative w-full h-[420px] sm:h-[460px] bg-[#f8fafc] select-none">
        {webglError ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-sm text-[#455a66]">
            <p className="font-bold text-[#1f2d35] mb-1">Podgląd WebGL 3D tymczasowo niedostępny</p>
            <p className="text-xs text-[#6d7b83]">
              Przełącz się na tryb 1 predyktora (2D) lub odśwież widok przeglądarki.
            </p>
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full touch-none" />
        )}

        {/* Projected Crisp DOM Axis Labels (Zero occlusion, zero blur) */}
        {!webglError && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
            <div
              ref={labelX1Ref}
              className="absolute top-0 left-0 px-2 py-0.5 rounded bg-white/95 border border-[#344b57]/30 text-[11px] font-bold text-[#344b57] shadow-2xs whitespace-nowrap"
            >
              X₁: {config.x1Label || 'X1'}
            </div>
            <div
              ref={labelX2Ref}
              className="absolute top-0 left-0 px-2 py-0.5 rounded bg-white/95 border border-[#2a7b6f]/35 text-[11px] font-bold text-[#1f5e54] shadow-2xs whitespace-nowrap"
            >
              X₂: {config.x2Label || 'X2'}
            </div>
            <div
              ref={labelYRef}
              className="absolute top-0 left-0 px-2 py-0.5 rounded bg-white/95 border border-[#e28b1f]/40 text-[11px] font-bold text-[#9a5508] shadow-2xs whitespace-nowrap"
            >
              Y: {config.yLabel || 'Y'}
            </div>
          </div>
        )}

        {/* Camera Presets Bar (Bottom-center dock inside viewport) */}
        {!webglError && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1 rounded-lg bg-white border border-[#cfd8dd] shadow-sm">
            {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSetCameraPreset(key)}
                className="px-2.5 py-1 rounded-md text-[11px] font-semibold text-[#344b57] hover:bg-[#f4f6f7] active:bg-[#e8edf0] transition-colors cursor-pointer whitespace-nowrap"
              >
                {key === 'iso' && <RotateCcw className="w-3 h-3 inline mr-1 text-[#e28b1f]" />}
                {CAMERA_PRESETS[key].label}
              </button>
            ))}
          </div>
        )}

        {/* Hover / Selected Point Inspector Overlay (Top-Right solid card) */}
        {(hoveredDiag || selectedDiag) && (
          <div className="absolute top-3 right-3 z-20 bg-white border border-[#cfd8dd] rounded-lg px-3 py-2 text-[11px] font-mono text-[#1f2d35] shadow-sm tabular-nums max-w-[260px]">
            {(() => {
              const d = selectedDiag || hoveredDiag!;
              return (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 font-sans">
                    <strong className="text-xs text-[#1f2d35]">
                      Obserwacja #{d.index} {d.isCustom ? '(własna)' : ''}
                    </strong>
                    {d.isInfluential && (
                      <span className="text-[10px] font-bold text-[#b91c1c]">Wpływowa</span>
                    )}
                  </div>
                  <div>
                    X₁={formatNum(d.x1, 1)}, X₂={formatNum(d.x2, 1)}, Y={formatNum(d.y, 1)}
                  </div>
                  <div className="text-[#5a6c77]">
                    ŷ={formatNum(d.yHat, 1)} · e={d.residual >= 0 ? '+' : ''}
                    {formatNum(d.residual, 2)} · Cook D={formatNum(d.cooksD, 3)}
                  </div>
                  {selectedDiag?.isCustom && (
                    <button
                      type="button"
                      onClick={() => {
                        onRemoveCustomPoint(selectedDiag.id);
                        setSelectedDiag(null);
                      }}
                      className="mt-1 w-full flex items-center justify-center gap-1 py-1 px-2 rounded bg-[#fef2f2] hover:bg-[#fee2e2] text-[#b91c1c] border border-[#fca5a5] font-sans font-semibold text-[11px] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Usuń ten punkt</span>
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Subtle Bottom Helper Strip */}
      <div className="px-3.5 py-2 border-t border-[#dfe5e8] bg-white flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5a6c77]">
        <span className="flex items-center gap-1.5">
          <MousePointerClick className="w-3.5 h-3.5 text-[#e28b1f] shrink-0" />
          <span>
            Kliknij siatkę podstawy, aby dodać punkt o wysokości <MathFormula math={`Y = ${config.customPointY}`} />, lub kliknij kulkę punktu, aby sprawdzić jej resztę i odległość Cooka.
          </span>
        </span>
      </div>
    </div>
  );
};
