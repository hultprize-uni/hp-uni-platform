// Shader del fondo del acceso: fondo casi negro con destellos azules y morados de la paleta; la estela del cursor lo deforma con sutileza.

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

  // Deformación sutil: cada punto de la estela desplaza y gira levemente el espacio a su alrededor.
  vec2 warp = vec2(0.0);
  for (int i = 0; i < TRAIL; i++) {
    vec2 d = uv - u_trail[i].xy;
    float g = u_trail[i].z * exp(-dot(d, d) / 0.11);
    warp += d * g * 0.05 + vec2(-d.y, d.x) * g * 0.08;
  }
  vec2 q = uv - warp;

  float t = u_time * 0.035;
  vec2 flow = vec2(fbm(q * 0.9 + t), fbm(q * 0.9 - t + 5.2));
  float blue = fbm(q * 0.85 + flow * 1.3 + vec2(0.0, t));
  float violet = fbm(q * 0.8 + flow * 1.1 + vec2(7.3, 2.1) - t);

  vec3 base = vec3(0.043, 0.043, 0.055);
  vec3 navy = vec3(0.17, 0.2, 0.62);
  vec3 cyan = vec3(0.07, 0.69, 0.91);
  vec3 purple = vec3(0.54, 0.157, 0.6);

  // Focos de color anclados a las esquinas, modulados por el ruido para que respiren.
  vec2 blueAt = vec2(aspect * 0.88, 0.14);
  vec2 violetAt = vec2(aspect * 0.1, 0.86);
  float blueGlow = exp(-dot(q - blueAt, q - blueAt) / 0.22) * (0.45 + blue);
  float violetGlow = exp(-dot(q - violetAt, q - violetAt) / 0.2) * (0.4 + violet);

  vec3 col = base;
  col += navy * blueGlow * 0.75;
  col += cyan * blueGlow * 0.07;
  col += purple * violetGlow * 0.4;
  col += navy * smoothstep(0.55, 0.8, blue) * 0.85;
  col += cyan * smoothstep(0.68, 0.9, blue) * 0.16;
  col += purple * smoothstep(0.62, 0.88, violet) * 0.45;

  // Viñeta: los bordes se mantienen negros y el centro queda libre para la tarjeta.
  col *= mix(1.0, 0.55, smoothstep(0.35, 1.05, length(frag - 0.5)));

  gl_FragColor = vec4(col, 1.0);
}
`;
