import {
  Color, DataTexture, DoubleSide, FloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh,
  NearestFilter, NoToneMapping, OrthographicCamera, PerspectiveCamera, PlaneGeometry, RGBAFormat,
  Scene, ShaderMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { loadFigure, touchFigure, type FigureId, type FigureMesh, type Touch } from './figure';
import { HUES, lookOf, TOUCH_RING, type RingLook } from './looks';
import {
  FIGURE_FRAG, FIGURE_VERT, LAYER_TEXELS, MAX_LAYERS, ROOM_FRAG, ROOM_VERT, SHADOW_FRAG, SHADOW_VERT,
} from './shaders';
import { HIDDEN, type Inset, type Mark, type Pose, type StageStatus } from './stageStore';

const TOP = 1.86; // just above the head, where the reveal finishes
const FOV = 22; // a long lens keeps the figure calm and undistorted

export type RoomLight = 'day' | 'night';

const LIGHT: Record<RoomLight, Record<string, string | number>> = {
  day: {
    pigment: '#1a2ab2', velvet: '#4a63ff', velvetAmount: 0.34, key: 1.78, sky: 0.4,
    shadow: '#1f3a6b', shadowAmount: 0.32, line: '#4d6148', lineAmount: 0.4,
    slice: '#1b2bd0', sliceBack: '#8c9bc4',
  },
  night: {
    pigment: '#2137d4', velvet: '#7f95ff', velvetAmount: 0.28, key: 1.3, sky: 0.34,
    shadow: '#02040f', shadowAmount: 0.55, line: '#5a6bd0', lineAmount: 0.4,
    slice: '#c9d6b4', sliceBack: '#4553a8',
  },
};

/** Critically damped easing: no overshoot, no sudden starts. */
class Ease {
  velocity = 0;
  constructor(public value: number, public target = value) {}
  step(dt: number, seconds: number) {
    if (seconds <= 0) {
      this.value = this.target;
      this.velocity = 0;
      return;
    }
    const w = 4.2 / seconds;
    const x = w * dt;
    const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const gap = this.value - this.target;
    const push = (this.velocity + w * gap) * dt;
    this.velocity = (this.velocity - w * push) * decay;
    this.value = this.target + (gap + push) * decay;
  }
  get moving() {
    return Math.abs(this.value - this.target) > 1e-4 || Math.abs(this.velocity) > 1e-3;
  }
}

interface Ring {
  key: string;
  at: Vector3;
  n: Vector3;
  color: Color;
  look: RingLook;
  seed: number;
  spacing: Ease;
  from: Ease;
  to: Ease;
  alive: Ease;
}

interface Tracked {
  el: HTMLElement;
  at: Vector3;
  n: Vector3;
}

export interface StageEvents {
  onStatus: (status: StageStatus) => void;
  onHover: (touch: Touch | null) => void;
  onTouch: (touch: Touch) => void;
}

export class Stage {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 0.1, 40);
  private lightCamera = new OrthographicCamera(-1.15, 1.15, 1.15, -1.15, 0.1, 6);
  private shadow: WebGLRenderTarget;
  private layerData = new Float32Array(LAYER_TEXELS * MAX_LAYERS * 4);
  private layerTexture: DataTexture;
  private shared: Record<string, { value: unknown }>;
  private body: ShaderMaterial;
  private silhouette: ShaderMaterial;
  private room: ShaderMaterial[] = [];
  private figure: Mesh | null = null;
  private mesh: FigureMesh | null = null;
  private figureId: FigureId | null = null;
  private wanted: FigureId = 'one';
  private swapping = false;

  private size = new Vector2(1, 1);
  private pose: Pose = HIDDEN;
  private ease = {
    x: new Ease(0), y: new Ease(0.9), z: new Ease(0), distance: new Ease(5.2),
    turn: new Ease(0), tilt: new Ease(0), shiftX: new Ease(0), shiftY: new Ease(0),
    lines: new Ease(0), solid: new Ease(0), scan: new Ease(0), floor: new Ease(1),
  };
  private turnFix = 0; // whole turns kept so the figure never unwinds
  private dragTurn = 0;
  private spin = 0;
  private rings: Ring[] = [];
  private touchRing: Ring;
  private tracked = new Map<string, Tracked>();

  private pointer = { x: 0, y: 0, over: false, fresh: false };
  private press: { x: number; y: number; id: number; turning: boolean; touch: boolean } | null = null;
  private hovered: Touch | null = null;
  private pointed: Touch | null = null;

  private still = false;
  private reading = false;
  private time = 0;
  private last = 0;
  private frame = 0;
  private dirty = true;
  private settled = false;
  private slow = 0;
  private density: number;
  private observer: ResizeObserver;
  private stopListening: () => void;
  private gone = false;

  constructor(private canvas: HTMLCanvasElement, private events: StageEvents) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.autoClear = false;
    this.density = Math.min(window.devicePixelRatio || 1, 2);

    this.shadow = new WebGLRenderTarget(512, 512, {
      generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter,
    });
    this.layerTexture = new DataTexture(this.layerData, LAYER_TEXELS, MAX_LAYERS, RGBAFormat, FloatType);
    this.layerTexture.minFilter = NearestFilter;
    this.layerTexture.magFilter = NearestFilter;

    const lightDir = new Vector3(0.6, 0.6, 0.86).normalize();
    this.lightCamera.position.copy(lightDir).multiplyScalar(3).add(new Vector3(0, 0.86, 0));
    this.lightCamera.lookAt(0, 0.86, 0);
    this.lightCamera.updateMatrixWorld();
    const lightMatrix = new Matrix4().multiplyMatrices(this.lightCamera.projectionMatrix, this.lightCamera.matrixWorldInverse);

    this.shared = {
      uTime: { value: 0 },
      uBreath: { value: 0 },
      uTurn: { value: new Matrix4() },
      uLayers: { value: this.layerTexture },
      uLayerCount: { value: 0 },
      uLightMatrix: { value: lightMatrix },
      uShadow: { value: this.shadow.texture },
    };
    const { shared } = this;
    this.body = new ShaderMaterial({
      vertexShader: FIGURE_VERT,
      fragmentShader: FIGURE_FRAG,
      side: DoubleSide,
      uniforms: {
        uTime: shared.uTime, uBreath: shared.uBreath, uTurn: shared.uTurn,
        uLayers: shared.uLayers, uLayerCount: shared.uLayerCount,
        uPigment: { value: new Color() }, uVelvet: { value: new Color() },
        uKey: { value: new Color() }, uSky: { value: new Color() },
        uKeyDir: { value: lightDir }, uAmbient: { value: 1 },
        uSolid: { value: 0 }, uLines: { value: 0 }, uScan: { value: new Vector2(-1, 0) },
        uSliceFront: { value: new Color() }, uSliceBack: { value: new Color() },
      },
    });
    this.silhouette = new ShaderMaterial({
      vertexShader: SHADOW_VERT,
      fragmentShader: SHADOW_FRAG,
      side: DoubleSide,
      uniforms: { uTurn: shared.uTurn, uBreath: shared.uBreath, uLightMatrix: shared.uLightMatrix },
    });
    for (const floor of [0, 1]) {
      const material = new ShaderMaterial({
        vertexShader: ROOM_VERT,
        fragmentShader: ROOM_FRAG,
        transparent: true,
        depthWrite: false,
        premultipliedAlpha: true,
        uniforms: {
          uShadow: shared.uShadow, uLightMatrix: shared.uLightMatrix, uTime: shared.uTime,
          uShadowColor: { value: new Color() }, uShadowStrength: { value: 0 },
          uLineColor: { value: new Color() }, uLineStrength: { value: 0 },
          uFloor: { value: floor }, uRipple: { value: 0.05 },
        },
      });
      const plane = new Mesh(new PlaneGeometry(9, floor ? 3.4 : 6), material);
      if (floor) {
        plane.rotation.x = -Math.PI / 2;
        plane.position.z = -0.72 + 1.7;
      } else {
        plane.position.set(0, 3, -0.72);
      }
      plane.renderOrder = -1;
      this.scene.add(plane);
      this.room.push(material);
    }

    this.touchRing = this.makeRing('touch', TOUCH_RING, new Color(HUES.faint));
    this.setLight('day');

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.stopListening = this.listen();
    this.resize();
    this.frame = requestAnimationFrame(this.tick);
  }

  /* ── What pages can ask for ────────────────────────────────────────────── */

  setPose(pose: Pose) {
    const before = this.pose;
    this.pose = pose;
    if (pose.turn !== before.turn || pose.look.some((v, i) => v !== before.look[i])) {
      // Fold the drag into the new pose, turning the short way round.
      const now = this.ease.turn.value;
      this.turnFix = Math.round((now - pose.turn) / (Math.PI * 2)) * Math.PI * 2;
      this.dragTurn = 0;
      this.spin = 0;
    }
    if (pose.show && !before.show) {
      this.aim();
      for (const key of ['x', 'y', 'z', 'distance', 'shiftX', 'shiftY', 'tilt', 'floor'] as const) this.jump(key);
      this.ease.turn.target = pose.turn + this.turnFix;
      this.ease.turn.value = this.still ? this.ease.turn.target : this.ease.turn.target - 0.5;
      this.ease.lines.value = 0;
      this.ease.solid.value = 0;
    }
    if (!pose.show) this.setHovered(null);
    this.wake();
  }

  setFigure(id: FigureId) {
    this.wanted = id;
    void this.swap();
  }

  setMarks(marks: Mark[]) {
    const seen = new Set<string>();
    for (const mark of marks) {
      const total = mark.layers.reduce((sum, l) => sum + l.intensity, 0);
      const spacing = Math.min(mark.reach / 4.6, (mark.reach * 1.18) / Math.max(total, 1));
      let from = 0;
      for (const { type, intensity } of mark.layers) {
        const key = `${mark.zone}/${type}`;
        seen.add(key);
        const look = lookOf(type).ring;
        let ring = this.rings.find((r) => r.key === key);
        if (!ring) {
          ring = this.makeRing(key, look, new Color(HUES[look.hue]));
          ring.from.value = from;
          ring.to.value = from + 0.4;
          ring.spacing.value = spacing;
          this.rings.push(ring);
        }
        ring.at.fromArray(mark.at);
        ring.n.fromArray(mark.n);
        ring.spacing.target = spacing;
        ring.from.target = from;
        ring.to.target = from + intensity;
        ring.alive.target = 1;
        from += intensity;
      }
    }
    for (const ring of this.rings) if (!seen.has(ring.key)) ring.alive.target = 0;
    this.wake();
  }

  /** Opens rings at a place without a pointer being there. */
  setPointed(touch: Touch | null) {
    this.pointed = touch;
    this.wake();
  }

  setReading(reading: boolean) {
    this.reading = reading;
    this.ease.scan.target = reading ? 1 : 0;
    this.wake();
  }

  /** Calm mode: nothing moves by itself and views change without travelling. */
  setStill(still: boolean) {
    this.still = still;
    this.wake();
  }

  setLight(light: RoomLight) {
    const l = LIGHT[light];
    const u = this.body.uniforms;
    u.uPigment.value.set(l.pigment);
    u.uVelvet.value.set(l.velvet).multiplyScalar(l.velvetAmount as number);
    u.uKey.value.setScalar(l.key as number);
    u.uSky.value.setScalar(l.sky as number);
    u.uSliceFront.value.set(l.slice);
    u.uSliceBack.value.set(l.sliceBack);
    for (const material of this.room) {
      material.uniforms.uShadowColor.value.set(l.shadow);
      material.uniforms.uLineColor.value.set(l.line);
    }
    this.strength = { shadow: l.shadowAmount as number, line: l.lineAmount as number };
    this.wake();
  }
  private strength = { shadow: 0.3, line: 0.4 };

  /** Keeps a DOM element pinned to a point on the body. */
  track(key: string, el: HTMLElement, at: number[], n: number[]) {
    this.tracked.set(key, { el, at: new Vector3().fromArray(at), n: new Vector3().fromArray(n) });
    this.wake();
    return () => {
      this.tracked.delete(key);
    };
  }

  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.stopListening();
    this.layerTexture.dispose();
    this.shadow.dispose();
    this.body.dispose();
    this.silhouette.dispose();
    this.room.forEach((m) => m.dispose());
    this.renderer.dispose();
  }

  /* ── Figures ───────────────────────────────────────────────────────────── */

  private async swap() {
    if (this.swapping || this.figureId === this.wanted) return;
    this.swapping = true;
    try {
      const id = this.wanted;
      if (!this.figure) this.events.onStatus('loading');
      const [mesh] = await Promise.all([loadFigure(id), this.figure ? this.dissolve() : null]);
      if (this.gone) return;
      if (this.figure) this.scene.remove(this.figure);
      this.mesh = mesh;
      this.figure = new Mesh(mesh.geometry, this.body);
      this.figure.frustumCulled = false;
      this.scene.add(this.figure);
      this.figureId = id;
      this.ease.lines.target = TOP;
      this.ease.solid.target = TOP;
      this.events.onStatus('ready');
      this.wake();
    } catch (error) {
      console.error('[stage]', error);
      if (!this.gone) this.events.onStatus('failed');
    } finally {
      this.swapping = false;
      if (!this.gone && this.figureId && this.figureId !== this.wanted) void this.swap();
    }
  }

  /** Thins the current figure to its contour lines so the next can take its place. */
  private dissolve() {
    this.ease.solid.target = 0;
    this.wake();
    return new Promise((done) => setTimeout(done, this.still ? 0 : 420));
  }

  private makeRing(key: string, look: RingLook, color: Color): Ring {
    let seed = 0;
    for (const c of key) seed = (seed * 31 + c.charCodeAt(0)) % 997;
    return {
      key, look, color, seed: seed / 10,
      at: new Vector3(), n: new Vector3(0, 0, 1),
      spacing: new Ease(0.02), from: new Ease(0), to: new Ease(2), alive: new Ease(0),
    };
  }

  private writeLayers(rings: Ring[]) {
    const d = this.layerData;
    rings.slice(0, MAX_LAYERS).forEach((r, i) => {
      const l = r.look;
      const [amount, detail, speed] = l.wobble ?? [0, 1, 0];
      const [rate, push] = l.beat ?? [0, 0];
      const [count, share, turn] = l.dash ?? [0, 1, 0];
      d.set([
        r.at.x, r.at.y, r.at.z, r.spacing.value,
        r.n.x, r.n.y, r.n.z, r.seed,
        r.from.value, r.to.value, l.weight, r.alive.value,
        r.color.r, r.color.g, r.color.b, l.fill ?? 0,
        amount, detail, speed, l.flow ?? 0,
        rate, push, count, share,
        turn, l.swirl ?? 0, l.sag ?? 0, l.squash ?? 0,
        l.shake ?? 0, l.soft ?? 0, l.push ?? 0, 0,
      ], i * LAYER_TEXELS * 4);
    });
    this.shared.uLayerCount.value = Math.min(rings.length, MAX_LAYERS);
    this.layerTexture.needsUpdate = true;
  }

  /* ── Camera ────────────────────────────────────────────────────────────── */

  private clearArea(inset: Inset) {
    const { x: w, y: h } = this.size;
    const px = (v: number, whole: number) => (v <= 1 ? v * whole : v);
    const left = px(inset.left, w), top = px(inset.top, h);
    return {
      left, top,
      width: Math.max(w - left - px(inset.right, w), 40),
      height: Math.max(h - top - px(inset.bottom, h), 40),
    };
  }

  private aim() {
    const { pose, ease, size } = this;
    const area = this.clearArea(pose.inset);
    const perMetre = Math.min(area.height / pose.span.height, area.width / pose.span.width);
    const turn = pose.turn + this.turnFix + this.dragTurn;
    const [x, y, z] = pose.look;
    ease.x.target = x * Math.cos(turn) + z * Math.sin(turn);
    ease.y.target = y;
    ease.z.target = 0;
    ease.distance.target = size.y / perMetre / 2 / Math.tan((FOV * Math.PI) / 360);
    ease.shiftX.target = (area.left + area.width / 2) / (size.x / 2) - 1;
    ease.shiftY.target = 1 - (area.top + area.height / 2) / (size.y / 2);
    ease.turn.target = turn;
    ease.tilt.target = pose.tilt;
    ease.floor.target = pose.floor;
  }

  private jump(key: keyof Stage['ease']) {
    this.ease[key].value = this.ease[key].target;
    this.ease[key].velocity = 0;
  }

  private placeCamera() {
    const { camera, ease } = this;
    const d = ease.distance.value, tilt = ease.tilt.value;
    camera.position.set(ease.x.value, ease.y.value + Math.sin(tilt) * d, ease.z.value + Math.cos(tilt) * d);
    camera.lookAt(ease.x.value, ease.y.value, ease.z.value);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    // Slide the picture rather than the camera, so the figure keeps its shape off-centre.
    camera.projectionMatrix.elements[8] = -ease.shiftX.value;
    camera.projectionMatrix.elements[9] = -ease.shiftY.value;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  /* ── Pointer ───────────────────────────────────────────────────────────── */

  private listen() {
    const blocked = (e: Event) =>
      e.target instanceof Element && !!e.target.closest('a,button,input,textarea,select,label,summary,dialog,[data-solid]');
    const place = (e: PointerEvent) => {
      const box = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - box.left) / box.width) * 2 - 1;
      this.pointer.y = 1 - ((e.clientY - box.top) / box.height) * 2;
      this.pointer.fresh = true;
    };
    const move = (e: PointerEvent) => {
      place(e);
      this.pointer.over = e.pointerType !== 'touch' && !blocked(e);
      const { press } = this;
      if (press && press.id === e.pointerId && this.pose.drag) {
        const dx = e.clientX - press.x;
        if (!press.turning && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - press.y)) press.turning = true;
        if (press.turning) {
          const step = (dx / Math.max(this.size.x, 420)) * 4.2;
          this.dragTurn += step;
          this.spin = step;
          press.x = e.clientX;
          press.y = e.clientY;
        }
      }
      this.wake();
    };
    const down = (e: PointerEvent) => {
      if (blocked(e) || !this.pose.show || (e.pointerType === 'mouse' && e.button !== 0)) return;
      place(e);
      this.spin = 0;
      this.press = { x: e.clientX, y: e.clientY, id: e.pointerId, turning: false, touch: e.pointerType === 'touch' };
    };
    const up = (e: PointerEvent) => {
      const { press } = this;
      this.press = null;
      if (!press || press.id !== e.pointerId || press.turning || !this.pose.touch) return;
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10 || blocked(e)) return;
      place(e);
      const touch = this.cast();
      if (touch) this.events.onTouch(touch);
    };
    const cancel = () => {
      this.press = null;
    };
    const leave = () => {
      this.pointer.over = false;
      this.wake();
    };
    const show = () => {
      this.last = 0;
      this.wake();
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    window.addEventListener('pointercancel', cancel, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', show);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      document.documentElement.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', show);
    };
  }

  private cast(): Touch | null {
    if (!this.mesh || !this.figure) return null;
    const far = new Vector3(this.pointer.x, this.pointer.y, 0.5).unproject(this.camera);
    const origin = this.camera.position.clone();
    const back = new Matrix4().makeRotationY(-this.ease.turn.value);
    const direction = far.sub(origin).normalize().transformDirection(back);
    return touchFigure(this.mesh, origin.applyMatrix4(back), direction);
  }

  private setHovered(touch: Touch | null) {
    if (touch?.zone !== this.hovered?.zone) this.events.onHover(touch);
    this.hovered = touch;
  }

  /* ── The loop ──────────────────────────────────────────────────────────── */

  private wake() {
    this.dirty = true;
    this.settled = false;
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    const first = this.size.x === 1;
    // Shadows and matte colour don't need every retina pixel; edges are smoothed anyway.
    this.density = Math.min(this.density, Math.max(1, Math.sqrt(3.4e6 / (w * h))));
    this.size.set(w, h);
    this.renderer.setPixelRatio(this.density);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    if (first) {
      this.aim();
      for (const key of Object.keys(this.ease) as (keyof Stage['ease'])[]) if (key !== 'lines' && key !== 'solid') this.jump(key);
    }
    this.wake();
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    if (document.hidden || !this.figure) return;
    if (!this.pose.show && !this.dirty) return;
    if (this.still && this.settled && !this.dirty) return;
    const dt = this.last ? Math.min((now - this.last) / 1000, 0.05) : 1 / 60;
    if (this.last) this.watchSpeed(now - this.last);
    this.last = now;
    this.advance(dt);
  };

  /** Moves everything on by dt seconds and draws. */
  private advance(dt: number) {
    const { ease, pose } = this;
    this.dirty = false;
    if (!this.still) {
      this.time += dt;
      if (this.reading) this.dragTurn += dt * 0.32;
    }
    if (!this.press?.turning && Math.abs(this.spin) > 1e-4) {
      this.dragTurn += this.spin;
      this.spin *= Math.exp(-dt * 5.5);
    }
    this.aim();
    if (!pose.show) {
      ease.lines.target = 0;
      ease.solid.target = 0;
    } else {
      ease.lines.target = TOP;
      if (!this.swapping) ease.solid.target = ease.lines.value > 0.5 ? TOP : 0;
    }

    const pace = this.still ? 0 : pose.pace;
    for (const key of ['x', 'y', 'z', 'distance', 'tilt', 'shiftX', 'shiftY', 'floor'] as const) ease[key].step(dt, pace);
    ease.turn.step(dt, this.still ? 0 : this.press?.turning ? 0.16 : pace);
    ease.lines.step(dt, this.still ? 0 : 1.05);
    ease.solid.step(dt, this.still ? 0 : this.swapping ? 0.4 : 1.25);
    ease.scan.step(dt, this.still ? 0 : 0.8);

    this.placeCamera();
    if (this.pointer.over && pose.touch && !this.press?.turning) {
      if (this.pointer.fresh || ease.turn.moving) this.setHovered(this.cast());
      this.pointer.fresh = false;
    } else if (this.hovered) {
      this.setHovered(null);
    }

    const rings = this.stepRings(dt);
    this.writeLayers(rings);
    this.draw();
    this.placeTracked();

    const moving = Object.values(ease).some((e) => e.moving) || rings.some((r) => r.alive.moving || r.to.moving);
    this.settled = !moving && !this.press;
    if (!pose.show && ease.lines.value < 0.01) this.settled = true;
    else if (!this.still || moving) this.dirty = true;
  }

  private stepRings(dt: number): Ring[] {
    const grow = this.still ? 0 : 0.55;
    for (const r of this.rings) {
      r.alive.step(dt, r.alive.target ? grow : grow * 0.6);
      r.spacing.step(dt, grow);
      r.from.step(dt, grow);
      r.to.step(dt, grow);
    }
    this.rings = this.rings.filter((r) => r.alive.target > 0 || r.alive.value > 0.02);
    const { touchRing: t } = this;
    const spot = this.hovered ?? this.pointed;
    t.alive.target = spot ? 1 : 0;
    if (spot) {
      const at = new Vector3().fromArray(spot.at);
      if (t.alive.value < 0.05) t.at.copy(at);
      else t.at.lerp(at, 1 - Math.exp(-dt * 26));
      t.n.fromArray(spot.n);
      t.spacing.target = 0.0125;
      t.to.target = 2.6;
    }
    t.spacing.step(dt, 0.1);
    t.to.step(dt, 0.1);
    t.alive.step(dt, this.still ? 0 : 0.3);
    return t.alive.value > 0.02 ? [...this.rings, t] : this.rings;
  }

  private draw() {
    const { renderer, body, ease, shared } = this;
    if (!this.figure) return;
    // Slow, even breathing: about six breaths a minute.
    const breath = this.still ? 0.3 : 0.5 - 0.5 * Math.cos((this.time * Math.PI * 2) / 9.6);
    shared.uTime.value = this.still ? 1.35 : this.time;
    shared.uBreath.value = breath;
    (shared.uTurn.value as Matrix4).makeRotationY(ease.turn.value);
    body.uniforms.uSolid.value = ease.solid.value;
    body.uniforms.uLines.value = ease.lines.value;
    const travel = this.still ? 0.62 : 0.5 - 0.5 * Math.cos((this.time * Math.PI * 2) / 7);
    (body.uniforms.uScan.value as Vector2).set(0.04 + travel * 1.62, ease.scan.value * 0.27);
    const presence = Math.min(ease.solid.value / 1.4, 1);
    this.room.forEach((m, i) => {
      m.uniforms.uShadowStrength.value = this.strength.shadow * presence;
      m.uniforms.uLineStrength.value = i ? this.strength.line * Math.min(ease.lines.value, 1) * ease.floor.value : 0;
      m.uniforms.uRipple.value = this.reading ? 0.32 : 0.05;
    });

    this.figure.material = this.silhouette;
    renderer.setRenderTarget(this.shadow);
    renderer.clear();
    renderer.render(this.figure, this.lightCamera);
    this.figure.material = this.body;
    renderer.setRenderTarget(null);
    renderer.clear();
    if (ease.lines.value > 0.005) renderer.render(this.scene, this.camera);
  }

  private placeTracked() {
    if (!this.tracked.size) return;
    const turn = this.shared.uTurn.value as Matrix4;
    const p = new Vector3(), n = new Vector3(), view = new Vector3();
    for (const { el, at, n: normal } of this.tracked.values()) {
      p.copy(at).applyMatrix4(turn);
      n.copy(normal).transformDirection(turn);
      const facing = n.dot(view.copy(this.camera.position).sub(p).normalize()) > 0.08;
      p.project(this.camera);
      el.style.transform = `translate3d(${((p.x + 1) / 2) * this.size.x}px, ${((1 - p.y) / 2) * this.size.y}px, 0)`;
      el.toggleAttribute('data-behind', !facing);
    }
  }

  /** Drops resolution on slow machines instead of dropping frames. */
  private watchSpeed(ms: number) {
    if (ms > 200) return; // the tab was away
    this.slow = ms > 30 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 45 && this.density > 1) {
      this.density = Math.max(1, this.density * 0.75);
      this.slow = 0;
      this.resize();
    }
  }
}
