"use client"

// ShaderBackground — WebGL "Plasma" background (based on 21st.dev Shader Builder).
// Zero dependencies, cursor disabled (u_cursorPresence = 0.0), flicker-free mobile scrolling
// (preserveDrawingBuffer: true, 100lvh GPU layer, address-bar resize hysteresis, context-loss recovery).

import { useEffect, useRef } from "react"

export type RgbTuple = [number, number, number]

export interface ShaderBackgroundProps {
  className?: string
  colors?: readonly string[]
  scale?: number
  intensity?: number
  warp?: number
  detail?: number
  contrast?: number
  brightness?: number
  saturation?: number
  vignette?: number
  blur?: number
  grain?: number
  seed?: number
  drift?: number
  timeScale?: number
  oklab?: boolean
  fallbackBackground?: string
}

const VERT = `attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}`

const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec3 u_colors[8];
uniform vec4 u_scene;      // resolution.xy, time, colour count
uniform vec4 u_shape;      // scale, intensity, paramA, warp
uniform vec4 u_surface;    // detail, contrast, brightness, saturation
uniform vec4 u_finish;     // hue, vignette, blur, grain
uniform vec4 u_transform;  // seed, rotation, drift, OKLab toggle
uniform vec4 u_space;      // offset.xy, pointer.xy
uniform vec4 u_cursor;

#define u_resolution u_scene.xy
#define u_time u_scene.z
#define u_colorCount u_scene.w
#define u_scale u_shape.x
#define u_intensity u_shape.y
#define u_warp u_shape.w
#define u_detail u_surface.x
#define u_contrast u_surface.y
#define u_brightness u_surface.z
#define u_saturation u_surface.w
#define u_vignette u_finish.y
#define u_grain u_finish.w
#ifdef GL_FRAGMENT_PRECISION_HIGH
#define u_seed u_transform.x
#else
#define u_seed mod(u_transform.x, 31.0)
#endif
#define u_drift u_transform.z

float grainHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 palette(float x) {
  float n = max(u_colorCount - 1.0, 1.0);
  float f = clamp(x, 0.0, 1.0) * n;
  vec3 col = u_colors[0];
  for (int i = 0; i < 7; i++) {
    if (float(i) < n) {
      col = mix(
        col,
        u_colors[i + 1],
        smoothstep(0.0, 1.0, clamp(f - float(i), 0.0, 1.0))
      );
    }
  }
  return col;
}

vec3 shade(vec2 p, float t) {
  float k = 2.0 + u_intensity * 6.0;
  float v = sin(p.x * k + t) + sin(p.y * k * 0.8 - t * 0.7)
    + sin((p.x + p.y) * k * 0.6 + t * 0.5)
    + sin(length(p) * k * 1.2 - t);
  return palette(0.5 + 0.5 * sin(v + u_seed));
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy)
    / min(u_resolution.x, u_resolution.y);

  // Cursor influence permanently disabled (u_cursor.x == 0.0)
  p *= u_scale;
  if (u_drift > 0.0001) {
    p += u_drift * vec2(sin(u_time * 0.31), cos(u_time * 0.23));
  }

  vec3 col = shade(p, u_time);

  if (abs(u_contrast - 1.0) > 0.0001) {
    col = (col - 0.5) * u_contrast + 0.5;
  }
  if (abs(u_saturation - 1.0) > 0.0001) {
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(luma), col, u_saturation);
  }
  if (abs(u_brightness) > 0.0001) {
    col += u_brightness;
  }
  if (u_vignette > 0.0001) {
    float vd = length(screenUv - 0.5) * 1.41421356;
    col *= 1.0 - u_vignette * smoothstep(0.35, 1.0, vd);
  }
  if (u_grain > 0.0001) {
    col += (grainHash(gl_FragCoord.xy + vec2(u_seed * 17.0, u_seed * 31.0)) - 0.5) * u_grain;
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`

const DEFAULT_COLORS = [
  "#060606",
  "#060606",
  "#111111",
  "#242424",
  "#464646",
  "#7A7A7A",
] as const

function hexToRgb01(hex: string): RgbTuple {
  let clean = hex.trim().replace(/^#/, "")
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("")
  }
  const r = Number.parseInt(clean.slice(0, 2), 16)
  const g = Number.parseInt(clean.slice(2, 4), 16)
  const b = Number.parseInt(clean.slice(4, 6), 16)
  return [
    Number.isFinite(r) ? r / 255 : 0,
    Number.isFinite(g) ? g / 255 : 0,
    Number.isFinite(b) ? b / 255 : 0,
  ]
}

function packPalette(colors: readonly string[]): {
  tuples: RgbTuple[]
  count: number
} {
  const source = colors.length > 0 ? colors.slice(0, 8) : [...DEFAULT_COLORS]
  const parsed = source.map(hexToRgb01)
  const last = parsed[parsed.length - 1]
  while (parsed.length < 8) {
    parsed.push([last[0], last[1], last[2]])
  }
  return { tuples: parsed, count: source.length }
}

interface UniformState {
  colors: RgbTuple[]
  colorCount: number
  scale: number
  intensity: number
  warp: number
  detail: number
  contrast: number
  brightness: number
  saturation: number
  vignette: number
  blur: number
  grain: number
  seed: number
  drift: number
  timeScale: number
  oklab: number
}

const pendingContextReleases = new WeakMap<HTMLCanvasElement, number>()

export function ShaderBackground({
  className = "",
  colors = DEFAULT_COLORS,
  scale = 1.25,
  intensity = 0.26,
  warp = 0.0,
  detail = 1.6,
  contrast = 1.0,
  brightness = -0.05,
  saturation = 0.0,
  vignette = 0.55,
  blur = 0.0,
  grain = 0.0,
  seed = 7.0,
  drift = 0.24,
  timeScale = 0.12,
  oklab = false,
  fallbackBackground = "radial-gradient(circle at 80% 18%, #262626 0%, #111111 40%, #060606 82%)",
}: ShaderBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const triggerRenderRef = useRef<(() => void) | null>(null)

  const makeState = (): UniformState => {
    const packed = packPalette(colors)
    return {
      colors: packed.tuples,
      colorCount: packed.count,
      scale,
      intensity,
      warp,
      detail,
      contrast,
      brightness,
      saturation,
      vignette,
      blur,
      grain,
      seed,
      drift,
      timeScale,
      oklab: oklab ? 1.0 : 0.0,
    }
  }

  const targetRef = useRef<UniformState>(makeState())
  const currentRef = useRef<UniformState>(makeState())

  useEffect(() => {
    targetRef.current = makeState()
    triggerRenderRef.current?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    colors.join(","),
    scale,
    intensity,
    warp,
    detail,
    contrast,
    brightness,
    saturation,
    vignette,
    blur,
    grain,
    seed,
    drift,
    timeScale,
    oklab,
  ])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const pendingRelease = pendingContextReleases.get(canvas)
    if (pendingRelease !== undefined) window.clearTimeout(pendingRelease)
    pendingContextReleases.delete(canvas)

    // preserveDrawingBuffer: true — критично против мигания при скролле на мобильных браузерах!
    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
      powerPreference: "low-power",
    })
    if (!gl) return

    let program: WebGLProgram | null = null
    let buf: WebGLBuffer | null = null
    let uni: {
      colors: WebGLUniformLocation | null
      scene: WebGLUniformLocation | null
      shape: WebGLUniformLocation | null
      surface: WebGLUniformLocation | null
      finish: WebGLUniformLocation | null
      transform: WebGLUniformLocation | null
      space: WebGLUniformLocation | null
      cursor: WebGLUniformLocation | null
    } | null = null

    const initPipeline = (): boolean => {
      const compile = (type: number, src: string) => {
        const shader = gl.createShader(type)
        if (!shader) return null
        gl.shaderSource(shader, src)
        gl.compileShader(shader)
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader)
          return null
        }
        return shader
      }

      const vs = compile(gl.VERTEX_SHADER, VERT)
      const fs = compile(gl.FRAGMENT_SHADER, FRAG)
      if (!vs || !fs) {
        if (vs) gl.deleteShader(vs)
        if (fs) gl.deleteShader(fs)
        return false
      }

      const prog = gl.createProgram()
      if (!prog) {
        gl.deleteShader(vs)
        gl.deleteShader(fs)
        return false
      }
      gl.attachShader(prog, vs)
      gl.attachShader(prog, fs)
      gl.linkProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog)
        return false
      }

      gl.useProgram(prog)
      const buffer = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW,
      )
      const loc = gl.getAttribLocation(prog, "a_position")
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

      program = prog
      buf = buffer
      uni = {
        colors: gl.getUniformLocation(prog, "u_colors"),
        scene: gl.getUniformLocation(prog, "u_scene"),
        shape: gl.getUniformLocation(prog, "u_shape"),
        surface: gl.getUniformLocation(prog, "u_surface"),
        finish: gl.getUniformLocation(prog, "u_finish"),
        transform: gl.getUniformLocation(prog, "u_transform"),
        space: gl.getUniformLocation(prog, "u_space"),
        cursor: gl.getUniformLocation(prog, "u_cursor"),
      }
      return true
    }

    if (!initPipeline()) return

    const colorFlat = new Float32Array(24)
    let lastCssW = 0
    let lastCssH = 0
    let raf = 0
    let resizeTimer = 0
    let lastNow: number | null = null
    let elapsedTime = 1.6
    let visible = document.visibilityState === "visible"
    let contextLost = false
    let disposed = false

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const resizeCanvas = (force = false): boolean => {
      const rect = canvas.getBoundingClientRect()
      const cssW = Math.max(1, Math.round(rect.width || window.innerWidth))
      const cssH = Math.max(1, Math.round(rect.height || window.innerHeight))

      // Игнорируем мелкие скачки высоты (сворачивание/разворачивание адресной строки
      // на iOS Safari и Android Chrome при листании), чтобы не сбрасывать WebGL-буфер.
      if (
        !force &&
        lastCssW > 0 &&
        Math.abs(cssW - lastCssW) < 4 &&
        Math.abs(cssH - lastCssH) < 180
      ) {
        return false
      }

      lastCssW = cssW
      lastCssH = cssH

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const rawW = Math.max(1, Math.round(cssW * dpr))
      const rawH = Math.max(1, Math.round(cssH * dpr))
      const pixelScale = Math.min(1, Math.sqrt(480_000 / Math.max(1, rawW * rawH)))
      const width = Math.max(1, Math.round(rawW * pixelScale))
      const height = Math.max(1, Math.round(rawH * pixelScale))

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
        return true
      }
      return false
    }

    const blendToTarget = (alpha: number) => {
      const cur = currentRef.current
      const tgt = targetRef.current
      let settling = false
      for (let i = 0; i < 8; i += 1) {
        for (let ch = 0; ch < 3; ch += 1) {
          const diff = tgt.colors[i][ch] - cur.colors[i][ch]
          if (Math.abs(diff) > 0.001) settling = true
          cur.colors[i][ch] += diff * alpha
          colorFlat[i * 3 + ch] = cur.colors[i][ch]
        }
      }
      const lerpNum = (a: number, b: number) => {
        if (Math.abs(b - a) > 0.001) settling = true
        return a + (b - a) * alpha
      }
      cur.colorCount = lerpNum(cur.colorCount, tgt.colorCount)
      cur.scale = lerpNum(cur.scale, tgt.scale)
      cur.intensity = lerpNum(cur.intensity, tgt.intensity)
      cur.contrast = lerpNum(cur.contrast, tgt.contrast)
      cur.brightness = lerpNum(cur.brightness, tgt.brightness)
      cur.saturation = lerpNum(cur.saturation, tgt.saturation)
      cur.vignette = lerpNum(cur.vignette, tgt.vignette)
      cur.grain = lerpNum(cur.grain, tgt.grain)
      cur.drift = lerpNum(cur.drift, tgt.drift)
      cur.seed = tgt.seed
      cur.timeScale = tgt.timeScale
      return settling
    }

    const draw = () => {
      if (contextLost || !uni || !program) return
      const cur = currentRef.current
      gl.uniform3fv(uni.colors, colorFlat)
      gl.uniform4f(
        uni.scene,
        canvas.width,
        canvas.height,
        elapsedTime,
        cur.colorCount,
      )
      gl.uniform4f(uni.shape, cur.scale, cur.intensity, 0.5, 0.0)
      gl.uniform4f(
        uni.surface,
        cur.detail,
        cur.contrast,
        cur.brightness,
        cur.saturation,
      )
      gl.uniform4f(uni.finish, 0.0, cur.vignette, 0.0, cur.grain)
      gl.uniform4f(uni.transform, cur.seed, 0.0, cur.drift, 0.0)
      gl.uniform4f(uni.space, 0.0, 0.0, 0.0, 0.0)
      gl.uniform4f(uni.cursor, 0.0, 0.0, 0.0, 0.3)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    function requestRender() {
      if (!disposed && !contextLost && visible && raf === 0) {
        raf = requestAnimationFrame(render)
      }
    }

    triggerRenderRef.current = () => {
      if (prefersReducedMotion) {
        blendToTarget(1)
        draw()
      } else {
        requestRender()
      }
    }

    function render(now: number) {
      raf = 0
      if (disposed || contextLost || !visible) return
      const dt = lastNow === null ? 0.016 : Math.min((now - lastNow) / 1000, 0.08)
      lastNow = now

      if (!prefersReducedMotion) {
        elapsedTime += dt * targetRef.current.timeScale
      }

      const blendFactor = prefersReducedMotion ? 1 : 1 - Math.exp(-6 * dt)
      const settling = blendToTarget(blendFactor)
      draw()

      const animated =
        !prefersReducedMotion && Math.abs(targetRef.current.timeScale) > 0.0001
      if (animated || settling) {
        requestRender()
      } else {
        lastNow = null
      }
    }

    const handleResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        if (disposed || contextLost) return
        if (resizeCanvas(false)) {
          // Сразу синхронно перерисовываем буфер после смены размера — без пустого кадра
          draw()
        }
      }, 120)
    }

    const handleOrientation = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        if (disposed || contextLost) return
        if (resizeCanvas(true)) {
          draw()
        }
      }, 180)
    }

    const onVisibilityChange = () => {
      visible = document.visibilityState === "visible"
      if (visible) {
        lastNow = null
        draw()
        requestRender()
      } else if (raf !== 0) {
        cancelAnimationFrame(raf)
        raf = 0
        lastNow = null
      }
    }

    const onContextLost = (e: Event) => {
      e.preventDefault()
      contextLost = true
      if (raf !== 0) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const onContextRestored = () => {
      contextLost = false
      if (initPipeline()) {
        resizeCanvas(true)
        blendToTarget(1)
        draw()
        if (!prefersReducedMotion) requestRender()
      }
    }

    window.addEventListener("resize", handleResize, { passive: true })
    window.addEventListener("orientationchange", handleOrientation, { passive: true })
    document.addEventListener("visibilitychange", onVisibilityChange)
    canvas.addEventListener("webglcontextlost", onContextLost)
    canvas.addEventListener("webglcontextrestored", onContextRestored)

    resizeCanvas(true)
    blendToTarget(1)
    draw()
    if (!prefersReducedMotion) {
      requestRender()
    }

    return () => {
      disposed = true
      triggerRenderRef.current = null
      window.clearTimeout(resizeTimer)
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", handleResize)
      window.removeEventListener("orientationchange", handleOrientation)
      document.removeEventListener("visibilitychange", onVisibilityChange)
      canvas.removeEventListener("webglcontextlost", onContextLost)
      canvas.removeEventListener("webglcontextrestored", onContextRestored)
      if (buf) gl.deleteBuffer(buf)
      if (program) gl.deleteProgram(program)
      const releaseTimer = window.setTimeout(() => {
        if (pendingContextReleases.get(canvas) !== releaseTimer) return
        pendingContextReleases.delete(canvas)
        gl.getExtension("WEBGL_lose_context")?.loseContext()
      }, 0)
      pendingContextReleases.set(canvas, releaseTimer)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className={`plasma-stage ${className}`.trim()}
      style={{ background: fallbackBackground }}
    >
      <canvas
        ref={canvasRef}
        id="berkut-live-background"
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          transform: "translate3d(0, 0, 0)",
        }}
      />
    </div>
  )
}

export default ShaderBackground
