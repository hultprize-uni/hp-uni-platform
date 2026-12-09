"use client";

import { useEffect, useRef, useState } from "react";
import { FRAGMENT_SHADER, TRAIL_POINTS, VERTEX_SHADER } from "./fluid-shader";
import styles from "./login.module.css";

/** Cuánto sigue la posición suavizada al cursor en cada fotograma (menor es más lento). */
const FOLLOW = 0.2;
/** Conversión de velocidad del cursor a fuerza de deformación. */
const SPEED_GAIN = 22;
/** Fracción de fuerza que conserva cada punto de la estela por fotograma. */
const DECAY = 0.955;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

/**
 * Fondo del acceso: degradado de la paleta que fluye lentamente y una rejilla que el cursor deforma al moverse.
 * Se dibuja con WebGL; si no está disponible o el sistema pide movimiento reducido, queda el respaldo CSS.
 */
export function LoginBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_res");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uCell = gl.getUniformLocation(program, "u_cell");
    const uTrail = gl.getUniformLocation(program, "u_trail");

    let dpr = 1;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas!.width = Math.max(1, Math.round(canvas!.clientWidth * dpr));
      canvas!.height = Math.max(1, Math.round(canvas!.clientHeight * dpr));
      gl!.viewport(0, 0, canvas!.width, canvas!.height);
    }
    resize();
    window.addEventListener("resize", resize);

    // Posición del cursor en el espacio del shader: x escalada por la relación de aspecto, y hacia arriba.
    const pointer = { x: 0.5, y: 0.5, seen: false };
    const smooth = { x: 0.5, y: 0.5 };
    const trail = new Float32Array(TRAIL_POINTS * 3);
    let head = 0;

    function onPointerMove(event: PointerEvent) {
      const width = canvas!.clientWidth || 1;
      const height = canvas!.clientHeight || 1;
      pointer.x = (event.clientX / width) * (width / height);
      pointer.y = 1 - event.clientY / height;
      if (!pointer.seen) {
        smooth.x = pointer.x;
        smooth.y = pointer.y;
        pointer.seen = true;
      }
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let frame = 0;
    let first = true;
    const start = performance.now();

    function render(now: number) {
      frame = requestAnimationFrame(render);
      if (document.hidden) return;

      const previousX = smooth.x;
      const previousY = smooth.y;
      smooth.x += (pointer.x - smooth.x) * FOLLOW;
      smooth.y += (pointer.y - smooth.y) * FOLLOW;
      const speed = Math.hypot(smooth.x - previousX, smooth.y - previousY);

      for (let i = 0; i < TRAIL_POINTS; i++) trail[i * 3 + 2] *= DECAY;
      const strength = Math.min(speed * SPEED_GAIN, 1);
      if (strength > 0.01) {
        trail[head * 3] = smooth.x;
        trail[head * 3 + 1] = smooth.y;
        trail[head * 3 + 2] = strength;
        head = (head + 1) % TRAIL_POINTS;
      }

      gl!.uniform2f(uRes, canvas!.width, canvas!.height);
      gl!.uniform1f(uTime, (now - start) / 1000);
      gl!.uniform1f(uCell, 48 * dpr);
      gl!.uniform3fv(uTrail, trail);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);

      if (first) {
        first = false;
        setReady(true);
      }
    }
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      // No se pierde el contexto aquí: React Strict Mode reutiliza el mismo canvas al montar de nuevo en desarrollo.
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.deleteBuffer(buffer);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className={`${styles.base} absolute inset-0`} />
      <div className={`${styles.grid} absolute inset-0`} />
      <canvas
        ref={canvasRef}
        className={`${styles.canvas} ${ready ? styles.canvasReady : ""} absolute inset-0 h-full w-full`}
      />
    </div>
  );
}
