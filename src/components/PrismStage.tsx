import { useEffect, useRef, useState } from 'react';

interface PrismStageProps {
  scrollProgress?: number;
}

const VERTEX_SHADER_SRC = `#version 300 es
precision highp float;

in vec3 aPosition;
in vec3 aNormal;

uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;

out vec3 vNormal;
out vec3 vWorldPos;
out vec3 vLocalPos;

void main() {
  vec4 world = uModel * vec4(aPosition, 1.0);
  vWorldPos = world.xyz;
  vLocalPos = aPosition;
  vNormal = mat3(uModel) * aNormal;
  gl_Position = uProj * uView * world;
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

in vec3 vNormal;
in vec3 vWorldPos;
in vec3 vLocalPos;

uniform float uTime;
uniform vec2 uPointer;
uniform float uScroll;

out vec4 outColor;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vec3(0.0, 0.0, 4.2) - vWorldPos);
  float ndotv = abs(dot(N, V));
  float fresnel = pow(1.0 - clamp(ndotv, 0.0, 1.0), 2.35);

  // Chromatic dispersion across facets (cyan / cobalt / magenta-violet rim)
  float phase = vLocalPos.y * 2.2 + vLocalPos.x * 1.4 + uTime * 0.85 + uScroll * 2.4;
  vec3 cyan = vec3(0.16, 0.88, 1.0);
  vec3 cobalt = vec3(0.24, 0.45, 1.0);
  vec3 prismViolet = vec3(0.68, 0.38, 1.0);
  vec3 edgeWarm = vec3(1.0, 0.45, 0.72);

  vec3 baseGlass = mix(cobalt, cyan, 0.5 + 0.5 * sin(phase));
  vec3 spectral = mix(baseGlass, prismViolet, 0.42 + 0.42 * cos(phase * 1.3));
  spectral = mix(spectral, edgeWarm, pow(fresnel, 3.0) * 0.45);

  // Specular highlight beam sweeping with pointer + time
  vec3 L = normalize(vec3(uPointer.x * 2.0 + sin(uTime * 0.7), uPointer.y * 1.8 + 0.9, 2.4));
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 36.0);

  // Facet edge line emphasis
  float edgeGlow = smoothstep(0.55, 0.98, fresnel);
  float alpha = clamp(0.11 + fresnel * 0.56 + spec * 0.55, 0.08, 0.85);
  vec3 color = spectral * (0.55 + fresnel * 1.35) + vec3(0.85, 0.97, 1.0) * (spec * 0.9 + edgeGlow * 0.25);

  outColor = vec4(color, alpha);
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function buildPyramidGeometry(): { positions: Float32Array; normals: Float32Array } {
  // Faceted triangular pyramid + inverted crystal base (octahedral prism)
  const apexTop: [number, number, number] = [0, 1.32, 0];
  const apexBottom: [number, number, number] = [0, -0.92, 0];
  const r = 1.18;
  const ring: Array<[number, number, number]> = [
    [0, -0.12, r],
    [r * 0.866, -0.12, -r * 0.5],
    [-r * 0.866, -0.12, -r * 0.5],
  ];

  const faces: Array<[[number, number, number], [number, number, number], [number, number, number]]> = [
    [apexTop, ring[0], ring[1]],
    [apexTop, ring[1], ring[2]],
    [apexTop, ring[2], ring[0]],
    [apexBottom, ring[1], ring[0]],
    [apexBottom, ring[2], ring[1]],
    [apexBottom, ring[0], ring[2]],
  ];

  const positions: number[] = [];
  const normals: number[] = [];

  for (const [a, b, c] of faces) {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;

    positions.push(...a, ...b, ...c);
    normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
  };
}

function perspectiveMatrix(fovRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1.0 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function modelMatrix(rx: number, ry: number, rz: number, scale: number): Float32Array {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);

  // R = Ry * Rx * Rz
  const m00 = (cy * cz + sy * sx * sz) * scale;
  const m01 = (cx * sz) * scale;
  const m02 = (-sy * cz + cy * sx * sz) * scale;

  const m10 = (-cy * sz + sy * sx * cz) * scale;
  const m11 = (cx * cz) * scale;
  const m12 = (sy * sz + cy * sx * cz) * scale;

  const m20 = (sy * cx) * scale;
  const m21 = (-sx) * scale;
  const m22 = (cy * cx) * scale;

  return new Float32Array([
    m00, m01, m02, 0,
    m10, m11, m12, 0,
    m20, m21, m22, 0,
    0, 0, 0, 1,
  ]);
}

export function PrismStage({ scrollProgress = 0 }: PrismStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const scrollRef = useRef(scrollProgress);
  const [webglFailed, setWebglFailed] = useState(false);

  scrollRef.current = scrollProgress;

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (window.matchMedia('(pointer: coarse)').matches) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerRef.current.targetX = nx;
      pointerRef.current.targetY = -ny;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
    });

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const program = createProgram(gl);
    if (!program) {
      setWebglFailed(true);
      return;
    }

    const { positions, normals } = buildPyramidGeometry();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 0, 0);

    const normBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, normals, gl.STATIC_DRAW);
    const normLoc = gl.getAttribLocation(program, 'aNormal');
    gl.enableVertexAttribArray(normLoc);
    gl.vertexAttribPointer(normLoc, 3, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(null);

    const uModel = gl.getUniformLocation(program, 'uModel');
    const uView = gl.getUniformLocation(program, 'uView');
    const uProj = gl.getUniformLocation(program, 'uProj');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uPointer = gl.getUniformLocation(program, 'uPointer');
    const uScroll = gl.getUniformLocation(program, 'uScroll');

    const viewMat = new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, -4.15, 1,
    ]);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width * dpr));
      const height = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
    };

    resize();
    window.addEventListener('resize', resize);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.CULL_FACE);

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = prefersReducedMotion ? 0 : (now - start) * 0.001;
      const ptr = pointerRef.current;
      ptr.x += (ptr.targetX - ptr.x) * 0.08;
      ptr.y += (ptr.targetY - ptr.y) * 0.08;

      const s = scrollRef.current;
      const aspect = Math.max(0.5, canvas.width / Math.max(1, canvas.height));
      const projMat = perspectiveMatrix(Math.PI / 4, aspect, 0.1, 30);

      const rx = 0.22 + ptr.y * 0.28 + s * 0.85 + Math.sin(t * 0.55) * 0.08;
      const ry = t * 0.42 + ptr.x * 0.55 + s * 2.2;
      const rz = Math.sin(t * 0.35) * 0.08 - ptr.x * 0.12;
      const scale = 1.0 + s * 0.38;
      const modMat = modelMatrix(rx, ry, rz, scale);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniformMatrix4fv(uModel, false, modMat);
      gl.uniformMatrix4fv(uView, false, viewMat);
      gl.uniformMatrix4fv(uProj, false, projMat);
      gl.uniform1f(uTime, t);
      gl.uniform2f(uPointer, ptr.x, ptr.y);
      gl.uniform1f(uScroll, s);

      gl.drawArrays(gl.TRIANGLES, 0, 18);
      gl.bindVertexArray(null);

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      gl.deleteBuffer(posBuffer);
      gl.deleteBuffer(normBuffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <svg
          viewBox="0 0 400 400"
          className="h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] opacity-65"
          style={{
            transform: `rotate(${scrollProgress * 36}deg) scale(${1 + scrollProgress * 0.25})`,
          }}
        >
          <defs>
            <linearGradient id="prismFallback" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.6" />
            </linearGradient>
          </defs>
          <polygon
            points="200,32 344,288 56,288"
            fill="url(#prismFallback)"
            stroke="#67e8f9"
            strokeWidth="1.5"
          />
          <polygon
            points="200,32 270,288 200,356"
            fill="rgba(34,211,238,0.12)"
            stroke="rgba(167,139,250,0.65)"
            strokeWidth="1"
          />
        </svg>
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
    />
  );
}
