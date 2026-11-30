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
uniform vec3 eye;
uniform float clock;
uniform int lightCount;
uniform vec4 lights[8];
uniform vec3 lightColors[8];
uniform int shadeCount;
uniform vec3 shadeMin[12];
uniform vec3 shadeMax[12];
out vec4 pixel;

float grain(vec2 p) {
  p = fract(p * vec2(.1031, .11369));
  p += dot(p, p.yx + 19.19);
  return fract(p.x * p.y * 31.32);
}
float blocked(vec3 point, vec3 ray) {
  vec3 inverse = 1. / (ray + vec3(.00001));
  for (int i = 0; i < 12; ++i) {
    if (i >= shadeCount) break;
    vec3 a = (shadeMin[i] - point) * inverse;
    vec3 b = (shadeMax[i] - point) * inverse;
    vec3 near = min(a,b), far = max(a,b);
    float start = max(max(near.x,near.y),near.z);
    float end = min(min(far.x,far.y),far.z);
    if (end > max(start,.015) && start < .965) return .25;
  }
  return 1.;
}
void main() {
  int kind = int(material.x + .5);
  vec3 base = tint;
  vec2 p = uv;
  float speck = grain(floor(p * 16.));
  if (kind == 1) {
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
  } else if (kind == 7 || kind == 8 || kind == 10) {
    vec4 art = texture(artwork, image);
    if (art.a < .5) discard;
    base *= art.rgb;
    if (kind == 10) {
      vec2 worldUV = point.xz;
      float swellA = sin(dot(worldUV, vec2(.105, .061)) + clock * .42 + sin(worldUV.x * .031 - clock * .15));
      float swellB = sin(dot(worldUV, vec2(-.052, .118)) - clock * .31 + cos(worldUV.y * .039 + clock * .12));
      float detail = sin(dot(worldUV, vec2(.41, .29)) + clock * 1.08 + swellB);
      vec3 normal = normalize(vec3(cos(swellA * 2.2) * .18 + cos(detail) * .035,
        1., cos(swellB * 2.4) * .16 + sin(detail) * .035));
      vec3 viewDirection = normalize(eye - point);
      vec3 sunDirection = normalize(vec3(-.43, .81, .39));
      float fresnel = pow(1. - max(dot(normal, viewDirection), 0.), 5.);
      float sunGlint = pow(max(dot(reflect(-sunDirection, normal), viewDirection), 0.), 76.);
      float broadGlint = pow(max(dot(reflect(-sunDirection, normal), viewDirection), 0.), 21.);
      float crest = .5 + .25 * swellA + .25 * swellB;
      vec3 ocean = mix(vec3(.035,.22,.34), vec3(.10,.48,.59), smoothstep(-.8,.8, crest));
      vec3 skyReflection = vec3(.31,.68,.91);
      float flowA = dot(worldUV, vec2(.44, .9)) * 2.5 + clock * 3.6;
      float flowB = dot(worldUV, vec2(-.83, .55)) * 3.1 - clock * 2.7;
      float streak = smoothstep(.45, .94, sin(flowA + sin(flowB * .36) * 2.4));
      float foam = smoothstep(.66, .91, swellA * .56 + swellB * .44);
      base = mix(ocean, skyReflection, .08 + fresnel * .32);
      base = mix(base, vec3(.56,.86,.91), streak * .78 + foam * .24);
      base += vec3(.9,.98,1.) * sunGlint * 2.1 + vec3(.5,.73,.82) * broadGlint * .38;
    }
  } else if (kind == 9) {
    float field = mod(floor(point.x * 2.5) + floor(point.z * 2.5), 2.);
    base *= .71 + .27 * field + .06 * speck;
  }

  if (kind <= 4 && kind > 0) {
    vec2 inset = min(faceUV, 1. - faceUV);
    base *= .83 + .17 * smoothstep(.0, .055, min(inset.x, inset.y));
  }
  float shape = .56 + .39 * max(0., facing.y) + .21 * max(0., facing.z) + .12 * max(0., facing.x);
  vec3 light = vec3(.58,.50,.44) * shape;
  if (point.z > 6.95 || kind == 10) {
    float sun = max(0., dot(facing, vec3(-.43,.81,.39)));
    light = vec3(.8,.87,.92) + vec3(.58,.49,.31) * sun;
    float cloudPhase = point.x * .15 + point.z * .1 + clock * .12;
    float cloudShade = .94 + .06 * sin(cloudPhase + sin(point.z * .08 - clock * .06));
    light *= cloudShade;
  }
  for (int i = 0; i < 8; ++i) {
    if (i >= lightCount) break;
    vec3 ray = lights[i].xyz - point;
    float distance = length(ray);
    float reach = max(0., 1. - distance / lights[i].w);
    float diffuse = max(0., dot(facing, ray / max(distance, .01)));
    if (i == 0 && reach > .01 && diffuse > .04 && facing.y > .5 && point.y < .04)
      diffuse *= blocked(point, ray);
    light += lightColors[i] * reach * reach * (.31 + .69 * diffuse);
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
  vec3 shaded = base * (light + material.y);
  shaded = shaded / (1. + max(shaded - .72, 0.) * .56);
  float cameraDistance = distance(eye, point);
  float haze = kind == 10 ? smoothstep(72., 220., cameraDistance) * .86 : min(.16, cameraDistance * .007);
  vec3 air = point.z > 6.95 || kind == 10 ? vec3(.38,.70,.93) : vec3(.23,.15,.115);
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

  quad(origin, u, v, normal, color, kind = 0, emission = 0, tile) {
    const width = Math.hypot(...u), height = Math.hypot(...v);
    for (const [s, t] of VERTICES) {
      const xyz = origin.map((value, axis) => value + u[axis] * s + v[axis] * t);
      const image = tile ? [tile[0] + tile[2] * s, tile[1] + tile[3] * (1 - t)] : [0, 0];
      this.vertices.push(...xyz, ...normal, ...rgb(color), s * width, t * height, ...image, kind, emission, s, t);
    }
  }

  box(x, y, z, w, h, d, color, kind = 1, emission = 0, angle = 0) {
    const size = [w, h, d], center = [x, y, z];
    for (const [corner, axisU, axisV, normal] of SIDES) {
      const origin = rotate(corner.map((value, axis) => (value - .5) * size[axis]), angle);
      const u = rotate(axisU.map((value, axis) => value * size[axis]), angle);
      const v = rotate(axisV.map((value, axis) => value * size[axis]), angle);
      this.quad(origin.map((value, axis) => value + center[axis]), u, v, rotate(normal, angle), color, kind, emission);
    }
  }

  panel(x, y, z, w, h, tile, angle = 0, emission = 0, color = 'ffffff') {
    const normal = rotate([0, 0, 1], angle);
    const u = rotate([w, 0, 0], angle);
    this.quad([x - u[0] / 2, y - h / 2, z - u[2] / 2], u, [0, h, 0], normal, color, 7, emission, tile);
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

export function createRenderer(canvas, artwork) {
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
  gl.clearColor(.34, .66, .91, 1);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, artwork);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.generateMipmap(gl.TEXTURE_2D);

  const uniforms = Object.fromEntries([
    'projection', 'view', 'hinge', 'rotation', 'eye', 'clock', 'lightCount', 'lights[0]', 'lightColors[0]',
    'shadeCount', 'shadeMin[0]', 'shadeMax[0]'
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
    gl.uniform1i(uniforms.shadeCount, shade.length);
    if (shade.length) {
      gl.uniform3fv(uniforms['shadeMin[0]'], shade.flatMap(box => box.min));
      gl.uniform3fv(uniforms['shadeMax[0]'], shade.flatMap(box => box.max));
    }
  }

  return { upload, begin, draw };
}
