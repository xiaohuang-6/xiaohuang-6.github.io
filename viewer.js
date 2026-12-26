// Interactive ribbon and ball-and-stick viewer. Coordinates derived from PDB
// 1M17, chain A (672–964) and its co-crystallized AQ4 ligand.
function geometry(buffer) {
  const raw = new Int16Array(buffer);
  const vertices = [],
    indices = [];
  for (let p = 0; p < raw.length;) {
    // Each sweep is a sequence of rings with the same number of vertices.
    const count = raw[p++],
      sides = raw[p++],
      ligand = raw[p++];
    const base = vertices.length / 7;
    for (let i = 0; i < count; i++) {
      vertices.push(raw[p++] / 25000, raw[p++] / 25000, raw[p++] / 25000, 0, 0, 0, ligand);
      if (i + sides >= count) continue;
      const a = base + i,
        b = (i + 1) % sides === 0 ? a - sides + 1 : a + 1;
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
    for (let j = 1; j < sides - 1; j++) {
      const end = base + count - sides;
      indices.push(base, base + j + 1, base + j, end, end + j, end + j + 1);
    }
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = 7 * indices[i],
      b = 7 * indices[i + 1],
      c = 7 * indices[i + 2];
    const x = vertices[b] - vertices[a],
      y = vertices[b + 1] - vertices[a + 1],
      z = vertices[b + 2] - vertices[a + 2];
    const u = vertices[c] - vertices[a],
      v = vertices[c + 1] - vertices[a + 1],
      w = vertices[c + 2] - vertices[a + 2];
    for (const k of [a, b, c]) {
      vertices[k + 3] += y * w - z * v;
      vertices[k + 4] += z * u - x * w;
      vertices[k + 5] += x * v - y * u;
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

const vertex = `
attribute vec3 point;
attribute vec3 normal;
attribute float gold;
attribute float burial;
varying float ao;
varying float ligand;
uniform vec2 angle;
uniform float size;
varying vec3 n;
varying vec3 pigment;
varying float depth;
vec3 orient(vec3 v) {
  vec2 c=cos(angle), s=sin(angle);
  vec3 q=vec3(c.x*v.x+s.x*v.z,v.y,c.x*v.z-s.x*v.x);
  return vec3(q.x,c.y*q.y-s.y*q.z,c.y*q.z+s.y*q.y);
}
void main(){
  vec3 pos=orient(point);
  ao = 1.- min(.53,burial*2.4);
  ligand=gold;
  gl_Position=vec4(pos.xy*size, -pos.z*.64, 1.);
  n=orient(normalize(normal));
  depth=pos.z;
  float d=clamp(.52+point.y*.58-point.x*.3,0.,1.);
  vec3 base=mix(vec3(.21,.17,.82),vec3(.08,.56,1.),smoothstep(.0,.62,d));
  base=mix(base,vec3(.56,1.,.96),smoothstep(.53,1.,d));
  pigment=mix(base,vec3(1.,.59,.065),gold);
}`;
const fragment = `
precision highp float;
varying float ao;
varying float ligand;
varying vec3 n;
varying vec3 pigment;
varying float depth;
void main(){
  vec3 N=normalize(n);
  if (N.z<0.) N=-N;
  vec3 eye=vec3(0.,0.,1.);
  vec3 key=normalize(vec3(-.6,.82,.66));
  vec3 fill=normalize(vec3(.85,.16,.56));
  float lambert=.45+.60*max(dot(N,key),0.)+.26*max(dot(N,fill),0.);
  float spec=.72*pow(max(dot(N,normalize(key+eye)),0.),48.)
            +.44*pow(max(dot(N,normalize(fill+eye)),0.),60.);
  float rim=pow(1.-max(N.z,0.),3.);
  vec3 edge=mix(vec3(.20,.6,1.),vec3(1.,.59,.12),ligand);
  float back=pow(max(dot(N,normalize(vec3(-.76,-.69,.14))),0.),4.);
  vec3 rgb=pigment*lambert + vec3(.31,.37,.68)*back + spec + edge*rim*.87;
  rgb*=mix(ao*clamp(1.03+.19*depth,.77,1.22),1.27,ligand);
  rgb+=ligand*vec3(.19,.039,.012);
  gl_FragColor=vec4(rgb,1.);
}`;

export async function createViewer(canvas) {
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true, powerPreference: "low-power" });

  const [response, ambient] = await Promise.all([
    fetch("assets/egfr.bin"),
    fetch("assets/shading.bin").catch(() => null),
  ]);
  if (!response.ok) throw Error("Unavailable mesh");
  const { vertices, indices } = geometry(await response.arrayBuffer());
  const values = ambient?.ok ? new Uint8Array(await ambient.arrayBuffer()) : new Uint8Array();
  if (!gl) {
    const { softwareViewer } = await import("./software-viewer.js");
    return softwareViewer(canvas, vertices, indices, values);
  }
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  for (const [kind, data] of [
    [gl.ARRAY_BUFFER, vertices],
    [gl.ELEMENT_ARRAY_BUFFER, indices],
  ]) {
    gl.bindBuffer(kind, gl.createBuffer());
    gl.bufferData(kind, data, gl.STATIC_DRAW);
  }
  for (const [name, len, offset] of [
    ["point", 3, 0],
    ["normal", 3, 3],
    ["gold", 1, 6],
  ]) {
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, len, gl.FLOAT, false, 28, offset * 4);
  }
  const shade = gl.getAttribLocation(program, "burial");
  if (ambient?.ok) {
    if (values.length === vertices.length / 7) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(shade);
      gl.vertexAttribPointer(shade, 1, gl.UNSIGNED_BYTE, true, 1, 0);
    }
  }
  const angle = gl.getUniformLocation(program, "angle"),
    size = gl.getUniformLocation(program, "size");
  let yaw = 0,
    pitch = 0;
  const draw = () => {
    const d = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    if (canvas.width !== d || canvas.height !== d) {
      canvas.width = canvas.height = d;
      gl.viewport(0, 0, d, d);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(angle, yaw, pitch);
    // Fit all orbit angles without clipping the terminal loops.
    gl.uniform1f(size, 0.85);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  };
  return {
    rotate(x, y) {
      yaw += x;
      pitch += y;
      draw();
    },
    reset() {
      yaw = pitch = 0;
      draw();
    },
  };
}
