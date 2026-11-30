// Material numbers follow the five swatches, left to right, in cabin-materials.png.
export const CABIN_FINISH = { floor: 12, joinery: 13, boards: 14, stone: 15, cloth: 16, winterPane: 17, lampshade: 18, cutStone: 19, fire: 20 };
export const LIGHT_KIND = { point: 0, shaded: 1, hearth: 2 };

const VERTEX = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in vec2 surface;
layout(location=4) in vec2 atlas;
layout(location=5) in vec2 finish;
layout(location=6) in vec2 faceCoord;
uniform mat4 projection;
uniform mat4 view;
uniform vec3 hinge;
uniform vec2 rotation;
out vec3 point;
out vec3 facing;
out vec3 tint;
out vec2 uv;
out vec2 image;
out vec2 faceUV;
flat out vec2 material;
vec3 rotate(vec3 v) {
  return vec3(v.x * rotation.x + v.z * rotation.y, v.y, -v.x * rotation.y + v.z * rotation.x);
}
void main() {
  point = rotate(position) + hinge;
  facing = rotate(normal);
  tint = color;
  uv = surface;
  image = atlas;
  faceUV = faceCoord;
  material = finish;
  gl_Position = projection * view * vec4(point, 1.);
}`;

const SKY = [.34, .66, .91];
const FRAGMENT = `#version 300 es
precision highp float;
in vec3 point;
in vec3 facing;
in vec3 tint;
in vec2 uv;
in vec2 image;
in vec2 faceUV;
flat in vec2 material;
uniform sampler2D artwork;
uniform highp sampler2DArray finishes;
uniform vec3 eye;
uniform float clock;
uniform int lightCount;
uniform vec4 lights[8];
uniform vec3 lightColors[8];
uniform int lightKinds[8];
uniform int shadeCount;
uniform vec3 shadeMin[12];
uniform vec3 shadeMax[12];
out vec4 pixel;
const vec3 sky = vec3(${SKY.join(', ')});

float grain(vec2 p) {
  p = fract(p * vec2(.1031, .11369));
  p += dot(p, p.yx + 19.19);
  return fract(p.x * p.y * 31.32);
}

float waterNoise(vec2 p) {
  vec2 cell = floor(p), f = smoothstep(0., 1., fract(p));
  return mix(mix(grain(cell), grain(cell + vec2(1., 0.)), f.x),
    mix(grain(cell + vec2(0., 1.)), grain(cell + 1.), f.x), f.y);
}

vec3 waterColor(bool ocean) {
  vec2 uv = point.xz;
  float swellA = dot(uv, vec2(.072, .041)) + clock * .49 + sin(uv.x * .024 - clock * .13) * .42;
  float swellB = dot(uv, vec2(-.058, .093)) - clock * .43 + cos(uv.y * .032 + clock * .11) * .36;
  float wind = waterNoise(uv * .34 - vec2(.23, .12) * clock);
  float rippleA = dot(uv, vec2(.92, .58)) + clock * 1.53 + sin(swellB) * .8 + wind * 3.;
  float rippleB = dot(uv, vec2(-2.8, 2.1)) - clock * 2.21 + cos(swellA) * .34 - wind * 2.;
  float detail = 1. - smoothstep(.14, .74, max(fwidth(uv.x), fwidth(uv.y)));
  vec2 slope = vec2(.072, .041) * cos(swellA) * .17 + vec2(-.058, .093) * cos(swellB) * .12;
  slope += detail * (vec2(.92, .58) * cos(rippleA) * .027 + vec2(-2.8, 2.1) * cos(rippleB) * .008);
  vec3 normal = normalize(vec3(-slope.x * 4., 1., -slope.y * 4.));
  vec3 ray = eye - point;
  vec3 view = normalize(ray);
  vec3 reflected = reflect(-view, normal);
  float fresnel = .025 + .975 * pow(1. - clamp(dot(normal, view), 0., 1.), 5.);
  vec3 skyReflection = mix(vec3(.60, .80, .90), vec3(.28, .57, .82), smoothstep(0., .66, reflected.y));
  float drift = clamp(.5 + .22 * sin(swellA) + .15 * sin(swellB) + .13 * sin(rippleA) * detail, 0., 1.);
  vec3 body = ocean ? mix(vec3(.035, .19, .30), vec3(.08, .34, .44), drift)
    : mix(vec3(.07, .27, .25), vec3(.20, .43, .34), drift);
  vec3 color = mix(body, skyReflection, fresnel);
  float glint = max(0., dot(reflected, normalize(vec3(-.43, .61, .39))));
  color += vec3(.69, .78, .79) * (pow(glint, 68.) * .84 + pow(glint, 16.) * .15);
  float crest = smoothstep(.63, 1., .55 * sin(rippleA) + .45 * sin(rippleB));
  color += vec3(.17, .30, .33) * crest * wind * detail * (.28 + .72 * fresnel);
  return mix(color, sky, smoothstep(92., 224., length(ray)));
}

float blocked(vec3 point, vec3 ray) {
  vec3 inverse = 1. / (ray + vec3(.00001));
  float visibility = 1.;
  for (int i = 0; i < 12; ++i) {
    if (i >= shadeCount) break;
    vec3 a = (shadeMin[i] - point) * inverse;
    vec3 b = (shadeMax[i] - point) * inverse;
    vec3 near = min(a,b), far = max(a,b);
    float start = max(max(near.x,near.y),near.z);
    float end = min(min(far.x,far.y),far.z);
    if (start < .965) {
      float overlap = (min(end, .965) - max(start, .015)) * length(ray);
      float penumbra = .13 + .20 * (1. - clamp(start, 0., 1.));
      visibility = min(visibility, mix(1., .34, smoothstep(0., penumbra, overlap)));
    }
  }
  return visibility;
}
float snow(vec2 p, float density, float speed, float seed) {
  vec2 field = p * density + vec2(clock * speed * .24 + seed, clock * speed);
  vec2 cell = floor(field);
  vec2 flake = .18 + .64 * vec2(grain(cell + seed), grain(cell - 8.7));
  float size = .022 + .048 * grain(cell + 7.3);
  float edge = max(.012, fwidth(field.x) * .48);
  return (1. - smoothstep(size - edge, size + edge, length(fract(field) - flake))) * step(.59, grain(cell + 1.2));
}
void main() {
  int kind = int(material.x + .5);
  if (kind == 10 || kind == 11) {
    pixel = vec4(waterColor(kind == 11), 1.);
    return;
  }
  if (kind == ${CABIN_FINISH.winterPane}) {
    vec3 landscape = texture(artwork, image).rgb;
    float flakes = .40 * snow(uv, 7.4, 1.2, 3.7) + .76 * snow(uv, 3.8, 1.7, 9.2);
    pixel = vec4(mix(landscape, vec3(.81, .87, .94), min(flakes, 1.)), 1.);
    return;
  }
  if (kind == ${CABIN_FINISH.fire}) {
    vec2 cell = floor(faceUV * vec2(92., 64.)) / vec2(92., 64.);
    float t = clock * 2.7 + material.y, y = cell.y;
    float x = cell.x * 2. - 1. + y * .13 * sin(t * 1.37 + y * 5.5);
    float tongues = .42 + .26 * sin(x * 12. + .9 * sin(t + x * 3.)) + .22 * waterNoise(vec2(x * 7.4, t - y * 3.));
    float edge = (1. - smoothstep(.35, 1., abs(x))) * tongues - y;
    if (edge <= 0.) discard;
    float core = smoothstep(.035, .33, edge + .13 * waterNoise(vec2(x * 6., y * 4. - t)));
    vec3 glow = mix(vec3(.96, .34, .10), vec3(1., .76, .26), core);
    glow = mix(glow, vec3(1., .92, .62), smoothstep(.35, .65, edge));
    pixel = vec4(glow, 1.);
    return;
  }
  vec3 base = tint;
  vec3 normal = normalize(facing);
  float polish = 0.;
  vec2 p = uv;
  float speck = grain(floor(p * 16.));
  if (kind >= ${CABIN_FINISH.floor} && kind <= ${CABIN_FINISH.cloth}) {
    int layer = kind - ${CABIN_FINISH.floor};
    vec2 uvScale = vec2(.27, .53);
    float relief = .0035;
    if (kind == ${CABIN_FINISH.floor}) {
      p = point.zx;
      polish = .13;
    } else if (kind == ${CABIN_FINISH.joinery}) {
      uvScale = vec2(.42, 3.);
      polish = .10;
    } else if (kind == ${CABIN_FINISH.boards}) {
      // The same upright boards continue across wall sections and over lintels.
      p = abs(normal.y) > .5 ? point.zx : vec2(point.y, abs(normal.x) > .5 ? point.z : point.x);
    } else if (kind == ${CABIN_FINISH.stone}) {
      p = abs(normal.y) > .5 ? point.xz : vec2(abs(normal.x) > .5 ? point.z : point.x, point.y);
      uvScale = vec2(.61, .35);
      relief = .012;
    } else if (kind == ${CABIN_FINISH.cloth}) {
      uvScale = vec2(1.6);
      relief = .0018;
    }
    float pattern = texture(finishes, vec3(p * uvScale, float(layer))).r;
    base *= mix(.45, 1.42, pattern);
    vec3 across = cross(dFdy(point), normal), along = cross(normal, dFdx(point));
    float area = dot(dFdx(point), across);
    vec3 gradient = dFdx(pattern) * across + dFdy(pattern) * along;
    normal = normalize(normal - relief * sign(area) * gradient / max(abs(area), .000001));
  } else if (kind == ${CABIN_FINISH.cutStone}) {
    float stone = texture(finishes, vec3(vec2(.034, .018) + faceUV * vec2(.18, .08), 3.)).r;
    vec2 inset = min(faceUV, 1. - faceUV);
    base *= (.70 + .50 * stone) * (.85 + .15 * smoothstep(0., .04, min(inset.x, inset.y)));
  } else if (kind == ${CABIN_FINISH.lampshade}) {
    float weave = texture(finishes, vec3(uv * 2., 4.)).r;
    float glow = 1.02 - .17 * faceUV.y + .18 * sin(3.14159 * faceUV.x);
    vec3 silk = mix(vec3(.96, .64, .30), vec3(1., .83, .51), (1. - faceUV.y) * .72);
    pixel = vec4(silk * glow * (.88 + .20 * weave), 1.);
    return;
  } else if (kind == 1) {
    float strips = grain(floor(p * vec2(3.0, 14.)));
    float knots = grain(floor(p * vec2(1.8, 5.)));
    base *= .78 + .16 * strips + .14 * knots + .10 * speck;
  } else if (kind == 2) {
    float weave = mod(floor(p.x * 24.) + floor(p.y * 24.), 2.);
    base *= .85 + .13 * speck + .07 * weave;
  } else if (kind == 3) {
    base *= .86 + .12 * grain(floor(p * 11.)) + .09 * speck;
  } else if (kind == 4) {
    base *= .88 + .10 * speck + .09 * grain(floor(p * 8.));
  } else if (kind == 5) {
    float row = floor(point.x / .29);
    vec2 board = vec2(point.x / .29, (point.z + grain(vec2(row, 4.)) * 1.68) / 1.68);
    vec2 seam = fract(board);
    float rim = step(.955, seam.x) + step(.991, seam.y);
    base *= (.78 + .29 * grain(floor(board))) * (1. - .28 * min(1., rim));
    base *= .88 + .16 * grain(floor(point.xz * vec2(22., 4.))) + .06 * speck;
  } else if (kind == 6) {
    base *= mix(.78, 1.02, step(.27, fract(p.y * 46.))) + .05 * speck;
  } else if (kind == 7 || kind == 8) {
    vec4 art = texture(artwork, image);
    if (art.a < .5) discard;
    base *= art.rgb;
    if (kind == 8 && point.z < 6.8) {
      base *= .76 + .38 * texture(finishes, vec3(p * 1.7, 4.)).r;
    }
  } else if (kind == 9) {
    float field = mod(floor(point.x * 2.5) + floor(point.z * 2.5), 2.);
    base *= .71 + .27 * field + .06 * speck;
  }

  if (kind <= 4 && kind > 0) {
    vec2 inset = min(faceUV, 1. - faceUV);
    base *= .83 + .17 * smoothstep(.0, .055, min(inset.x, inset.y));
  }
  float shape = .56 + .39 * max(0., normal.y) + .21 * max(0., normal.z) + .12 * max(0., normal.x);
  vec3 light = vec3(.58,.50,.44) * shape;
  if (point.z > 6.95) {
    float sun = max(0., dot(facing, vec3(-.43,.81,.39)));
    light = vec3(.8,.87,.92) + vec3(.58,.49,.31) * sun;
    float cloudPhase = point.x * .15 + point.z * .1 + clock * .12;
    float cloudShade = .94 + .06 * sin(cloudPhase + sin(point.z * .08 - clock * .06));
    light *= cloudShade;
  }
  vec3 highlights = vec3(0.);
  vec3 toEye = normalize(eye - point);
  for (int i = 0; i < 8; ++i) {
    if (i >= lightCount) break;
    vec3 ray = lights[i].xyz - point;
    float distance = length(ray);
    float reach = max(0., 1. - distance / lights[i].w);
    vec3 toLight = ray / max(distance, .01);
    float diffuse = max(0., dot(normal, toLight));
    float exposure = reach * reach;
    if (lightKinds[i] == ${LIGHT_KIND.shaded})
      exposure *= 1. - .78 * smoothstep(-.05, .64, -toLight.y);
    if (reach > .01 && diffuse > .03) {
      vec3 start = point + facing * .012;
      if (lightKinds[i] == ${LIGHT_KIND.hearth}) {
        vec3 spread = vec3(0., .06, .20);
        exposure *= (blocked(start, ray - spread) + blocked(start, ray + spread)) * .5;
      } else if (i == 0 && facing.y > .5 && point.y < .04) exposure *= blocked(start, ray);
    }
    light += lightColors[i] * exposure * (.15 + .85 * diffuse);
    if (polish > 0. && diffuse > 0.) {
      float reflection = max(dot(normal, normalize(toLight + toEye)), 0.);
      highlights += lightColors[i] * exposure * polish * pow(reflection, 28.) * diffuse;
    }
  }
  if (facing.y > .5 && point.y < .03 && point.y > -.03) {
    float contact = 1.;
    for (int i = 0; i < 12; ++i) {
      if (i >= shadeCount) break;
      vec2 d = max(max(shadeMin[i].xz - point.xz, vec2(0.)), point.xz - shadeMax[i].xz);
      contact = min(contact, .57 + .43 * smoothstep(.01, .29, length(d)));
    }
    light *= contact;
  }
  vec3 shaded = base * (light + material.y) + highlights;
  shaded = shaded / (1. + max(shaded - .72, 0.) * .56);
  float cameraDistance = distance(eye, point);
  float haze = min(.16, cameraDistance * .007);
  vec3 air = point.z > 6.95 ? sky : vec3(.23,.15,.115);
  pixel = vec4(mix(shaded, air, haze), 1.);
}`;

const SIDES = [
  [[0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1]],
  [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, -1]],
  [[0, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]],
  [[1, 0, 1], [0, 0, -1], [0, 1, 0], [1, 0, 0]],
  [[0, 1, 1], [1, 0, 0], [0, 0, -1], [0, 1, 0]],
  [[0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]]
];
const VERTICES = [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]];
const PALETTE = new Map();

function rgb(hex) {
  if (!PALETTE.has(hex)) PALETTE.set(hex, [0, 2, 4].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255));
  return PALETTE.get(hex);
}

function rotate([x, y, z], angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [x * c + z * s, y, -x * s + z * c];
}

export class Geometry {
  vertices = [];

  quad(origin, u, v, normal, color, kind = 0, emission = 0, tile, upperRatio = 1) {
    const width = Math.hypot(...u), height = Math.hypot(...v);
    const alongV = kind === CABIN_FINISH.joinery && height > width;
    for (const [s, t] of VERTICES) {
      const across = t ? .5 + (s - .5) * upperRatio : s;
      const xyz = origin.map((value, axis) => value + u[axis] * across + v[axis] * t);
      const image = tile ? [tile[0] + tile[2] * s, tile[1] + tile[3] * (1 - t)] : [0, 0];
      const uCoord = s * width, vCoord = t * height;
      this.vertices.push(...xyz, ...normal, ...rgb(color), alongV ? vCoord : uCoord, alongV ? uCoord : vCoord,
        ...image, kind, emission, s, t);
    }
  }

  box(x, y, z, w, h, d, color, kind = 1, emission = 0, angle = 0, roll = 0) {
    const size = [w, h, d], center = [x, y, z];
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const orient = roll ? ([a, b, c]) => rotate([a * cr - b * sr, a * sr + b * cr, c], angle) : v => rotate(v, angle);
    for (const [corner, axisU, axisV, normal] of SIDES) {
      const origin = orient(corner.map((value, axis) => (value - .5) * size[axis]));
      const u = orient(axisU.map((value, axis) => value * size[axis]));
      const v = orient(axisV.map((value, axis) => value * size[axis]));
      this.quad(origin.map((value, axis) => value + center[axis]), u, v, orient(normal), color, kind, emission);
    }
  }

  panel(x, y, z, w, h, tile, angle = 0, emission = 0, color = 'ffffff', kind = 7) {
    const normal = rotate([0, 0, 1], angle);
    const u = rotate([w, 0, 0], angle);
    this.quad([x - u[0] / 2, y - h / 2, z - u[2] / 2], u, [0, h, 0], normal, color, kind, emission, tile);
  }

  rug(x, y, z, w, d, tile, color = 'ffffff', kind = 8) {
    this.quad([x - w / 2, y, z + d / 2], [w, 0, 0], [0, 0, -d], [0, 1, 0], color, kind, 0, tile);
  }
}

function cameraMatrix(eye, yaw, pitch) {
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const right = [c, 0, s], up = [-s * sp, cp, c * sp], back = [-s * cp, -sp, c * cp];
  const dot = axis => -axis.reduce((sum, value, i) => sum + value * eye[i], 0);
  return [right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0,
    dot(right), dot(up), dot(back), 1];
}

export function fieldOfView(aspect) {
  return Math.max(Math.PI / 3.18, Math.min(1.70, 2 * Math.atan(.72 / aspect)));
}

export function createRenderer(canvas, artwork, materials) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true });
  if (!gl) throw new Error('当前浏览器无法启动 WebGL 2。请在启用图形加速的浏览器中打开。');
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.clearColor(...SKY, 1);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, artwork);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.generateMipmap(gl.TEXTURE_2D);

  // Each finish repeats and mipmaps independently, including at oblique viewing angles.
  const tileSize = materials.height, layers = materials.width / tileSize;
  const swatch = document.createElement('canvas');
  swatch.width = swatch.height = tileSize;
  const brush = swatch.getContext('2d');
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1 + Math.floor(Math.log2(tileSize)), gl.RGBA8, tileSize, tileSize, layers);
  for (let layer = 0; layer < layers; layer++) {
    brush.drawImage(materials, layer * tileSize, 0, tileSize, tileSize, 0, 0, tileSize, tileSize);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, tileSize, tileSize, 1, gl.RGBA, gl.UNSIGNED_BYTE, swatch);
  }
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.uniform1i(gl.getUniformLocation(program, 'finishes'), 1);
  gl.activeTexture(gl.TEXTURE0);

  const uniforms = Object.fromEntries([
    'projection', 'view', 'hinge', 'rotation', 'eye', 'clock', 'lightCount', 'lights[0]', 'lightColors[0]',
    'lightKinds[0]', 'shadeCount', 'shadeMin[0]', 'shadeMax[0]'
  ].map(name => [name, gl.getUniformLocation(program, name)]));

  function upload(geometry) {
    const vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geometry.vertices), gl.STATIC_DRAW);
    let offset = 0;
    [3, 3, 3, 2, 2, 2, 2].forEach((size, index) => {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, 68, offset * 4);
      offset += size;
    });
    return { vao, count: geometry.vertices.length / 17 };
  }

  function draw(mesh, position = [0, 0, 0], angle = 0) {
    gl.bindVertexArray(mesh.vao);
    gl.uniform3fv(uniforms.hinge, position);
    gl.uniform2f(uniforms.rotation, Math.cos(angle), Math.sin(angle));
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  function begin(eye, yaw, pitch, points, shade, time) {
    const scale = Math.min(devicePixelRatio || 1, 1.5, 1560 / canvas.clientWidth, 1040 / canvas.clientHeight);
    const width = Math.max(1, Math.round(canvas.clientWidth * scale));
    const height = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const aspect = width / height, f = 1 / Math.tan(fieldOfView(aspect) / 2);
    const near = .045, far = 240;
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uniforms.projection, false, [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0,
      (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
    gl.uniformMatrix4fv(uniforms.view, false, cameraMatrix(eye, yaw, pitch));
    gl.uniform3fv(uniforms.eye, eye);
    gl.uniform1f(uniforms.clock, time / 1000);
    gl.uniform1i(uniforms.lightCount, points.length);
    gl.uniform4fv(uniforms['lights[0]'], points.flatMap(light => [...light.position, light.radius]));
    gl.uniform3fv(uniforms['lightColors[0]'], points.flatMap(light => light.color));
    gl.uniform1iv(uniforms['lightKinds[0]'], points.map(light => light.kind));
    gl.uniform1i(uniforms.shadeCount, shade.length);
    if (shade.length) {
      gl.uniform3fv(uniforms['shadeMin[0]'], shade.flatMap(box => box.min));
      gl.uniform3fv(uniforms['shadeMax[0]'], shade.flatMap(box => box.max));
    }
  }

  return { upload, begin, draw };
}
