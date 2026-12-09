// Shader del fondo del acceso: degradado de la paleta que fluye y una rejilla, ambos deformados por la estela del cursor.

/** Cantidad de puntos de la estela del cursor; debe coincidir con TRAIL en el fragment shader. */
export const TRAIL_POINTS = 24;

export const VERTEX_SHADER = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

export const FRAGMENT_SHADER = `
precision highp float;
#define TRAIL 24
uniform vec2 u_res;
uniform float u_time;
uniform float u_cell;
uniform vec3 u_trail[TRAIL];

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.02 + vec2(17.0, 9.0);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 frag = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / u_res.y;
  vec2 uv = vec2(frag.x * aspect, frag.y);

  // Deformación: cada punto de la estela empuja y gira el espacio a su alrededor.
  vec2 warp = vec2(0.0);
  for (int i = 0; i < TRAIL; i++) {
    vec2 d = uv - u_trail[i].xy;
    float g = u_trail[i].z * exp(-dot(d, d) / 0.05);
    warp += d * g * 0.16 + vec2(-d.y, d.x) * g * 0.26;
  }
  vec2 q = uv - warp;

  float t = u_time * 0.045;
  vec2 flow = vec2(fbm(q * 1.3 + t), fbm(q * 1.3 - t + 5.2));
  float n = fbm(q * 1.1 + flow * 1.5 + t);

  vec3 ink = vec3(0.098);
  vec3 navy = vec3(0.161, 0.145, 0.388);
  vec3 plum = vec3(0.29, 0.114, 0.32);
  vec3 pink = vec3(0.918, 0.282, 0.6);
  vec3 cyan = vec3(0.071, 0.694, 0.906);

  vec3 col = mix(ink, navy, smoothstep(0.25, 0.55, n));
  col = mix(col, plum, smoothstep(0.5, 0.75, n));
  col = mix(col, pink * 0.62, smoothstep(0.7, 0.92, n) * 0.55);
  col = mix(col, cyan * 0.6, smoothstep(0.3, 0.12, n) * 0.35);

  // Rejilla en el mismo espacio deformado, para que la deformación se aprecie.
  vec2 gq = q * u_res.y / u_cell;
  vec2 g = abs(fract(gq) - 0.5);
  float line = smoothstep(0.46, 0.5, max(g.x, g.y));
  float mask = smoothstep(0.95, 0.25, length(frag - vec2(0.5, 0.45)));
  col += line * 0.075 * mask;

  gl_FragColor = vec4(col, 1.0);
}
`;
