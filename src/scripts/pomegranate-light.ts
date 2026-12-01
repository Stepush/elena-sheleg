import { createSeedMaterial } from './pomegranate-material';
import { stepLight, lightSettled } from './pomegranate-motion.mjs';

const vertexSource = `
 attribute vec2 a_position;
 varying highp vec2 v_uv;
 void main() {
  v_uv = vec2(a_position.x * .5 + .5, .5 - a_position.y * .5);
  gl_Position = vec4(a_position, 0., 1.);
 }
`;

const fragmentSource = `
 precision highp float;
 varying highp vec2 v_uv;
 uniform sampler2D u_photo;
 uniform sampler2D u_normal;
 uniform sampler2D u_depth;
 uniform sampler2D u_material;
 uniform vec2 u_resolution;
 uniform vec4 u_crop;
 uniform float u_direction;
 uniform float u_activity;

 vec3 surfaceNormal(vec2 uv) {
  // Data textures are linear; do not gamma-decode the normal/depth maps.
  vec2 texel = vec2(1. / 1536., 1. / 1024.);
  vec3 encoded = texture2D(u_normal, uv).rgb * .6
   + texture2D(u_normal, uv + vec2(texel.x, 0.)).rgb * .1
   + texture2D(u_normal, uv - vec2(texel.x, 0.)).rgb * .1
   + texture2D(u_normal, uv + vec2(0., texel.y)).rgb * .1
   + texture2D(u_normal, uv - vec2(0., texel.y)).rgb * .1;
  vec3 n = encoded * 2. - 1.;
  n.z = max(n.z, .16);
  return normalize(mix(vec3(0., 0., 1.), normalize(n), .88));
 }

 float visibility(vec2 uv, vec3 light, float height) {
  // Short, biased height-field rays add only soft local contact shadows.
  // This cannot reconstruct geometry hidden behind the photograph's visible surfaces.
  float occlusion = 0.;
  vec2 ray = vec2(light.x / 1.5, -light.y);
  for (int i = 1; i <= 6; i++) {
   float distance = float(i) * .009;
   vec2 sampleUV = clamp(uv + ray * distance, vec2(0.), vec2(1.));
   float blocker = texture2D(u_depth, sampleUV).r;
   float rayHeight = height + distance * light.z * 3.;
   occlusion = max(occlusion, smoothstep(.025, .09, blocker - rayHeight) * (1. - distance * 5.));
  }
  return 1. - occlusion * .28 * smoothstep(.06, .16, height);
 }

 float specular(vec3 normal, vec3 light, float wetness) {
  vec3 halfway = normalize(light + vec3(0., 0., 1.));
  return pow(max(dot(normal, halfway), 0.), mix(18., 48., wetness)) * max(dot(normal, light), 0.);
 }

 void main() {
  // These coordinates never move: the one source photo supplies ALL visible geometry.
  vec2 photoUV = (v_uv * u_resolution - u_crop.xy) / u_crop.zw;
  vec3 photo = texture2D(u_photo, photoUV).rgb;
  vec3 linear = pow(photo, vec3(2.2));
  vec3 normal = surfaceNormal(photoUV);
  float height = texture2D(u_depth, photoUV).r;
  vec3 reference = normalize(vec3(-.45, .65, 1.05));
  // The reference is already left of camera: asymmetric offsets give balanced ±69° endpoints.
  float direction = clamp(u_direction, -1., 1.);
  float angle = 1.2 * direction + .4 * direction * direction;
  vec3 light = vec3(reference.x * cos(angle) + reference.z * sin(angle), reference.y,
   -reference.x * sin(angle) + reference.z * cos(angle));
  float originalDiffuse = .16 + .84 * max(dot(normal, reference), 0.);
  float currentDiffuse = .16 + .84 * max(dot(normal, light), 0.);
  float originalVisibility = visibility(photoUV, reference, height);
  float currentVisibility = visibility(photoUV, light, height);
  float surface = smoothstep(.08, .35, height);
  float ratio = mix(1., clamp(currentDiffuse * currentVisibility / (originalDiffuse * originalVisibility), .22, 2.6), surface);
  // Compensate for a reference light instead of lighting an already-lit photo a second time.
  // At direction 0, ratio = 1 and specularDelta = 0, preserving the original exactly.
  float redness = (photo.r - min(photo.g, photo.b)) / max(photo.r, .01);
  float wetness = texture2D(u_material, photoUV).r * smoothstep(.25, .6, redness);
  float specularDelta = specular(normal, light, wetness) - specular(normal, reference, wetness);
  float highlightRoom = 1. - smoothstep(.45, .85, max(photo.r, max(photo.g, photo.b)));
  // Roll off bright areas without clipping texture; keep the distant backdrop's exposure steady.
  vec3 illuminated = linear * ratio / (1. + linear * (ratio - 1.));
  vec3 color = illuminated + vec3(1., .88, .8) * specularDelta
   * mix(.003, .035, wetness) * highlightRoom;
  gl_FragColor = vec4(pow(clamp(color, 0., 1.), vec3(1. / 2.2)), u_activity);
 }
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
 const shader = gl.createShader(type);
 if (!shader) throw new Error('Cannot create pomegranate shader');
 gl.shaderSource(shader, source);
 gl.compileShader(shader);
 if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
  const message = gl.getShaderInfoLog(shader);
  gl.deleteShader(shader);
  throw new Error(message || 'Cannot compile pomegranate shader');
 }
 return shader;
}

export function mountPomegranateLight(canvas: HTMLCanvasElement, hero: HTMLElement, image: HTMLImageElement) {
 const enabled = matchMedia('(min-width: 601px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
 let cleanup: (() => void) | undefined;
 let generation = 0;

 const configure = async () => {
  const current = ++generation;
  cleanup?.();
  cleanup = undefined;
  canvas.dataset.state = 'inactive';
  if (!enabled.matches) return;
  try {
   canvas.dataset.state = 'loading';
   const maps = ['normal', 'depth'].map(name => {
    const map = new Image();
    map.decoding = 'async';
    map.fetchPriority = 'low';
    map.src = `/images/pomegranate-${name}.png`;
    return map;
   });
   await Promise.all([image.decode(), ...maps.map(map => map.decode())]);
   if (maps.some(map => map.naturalWidth !== image.naturalWidth || map.naturalHeight !== image.naturalHeight)) throw new Error('Surface maps must match the source dimensions');
   if (current !== generation || !canvas.isConnected) return;
   cleanup = createRenderer(canvas, hero, image, maps);
  } catch (error) {
   // The original photo remains underneath the transparent enhancement.
   canvas.dataset.state = 'fallback';
   console.warn('Pomegranate light unavailable:', error);
  }
 };
 enabled.addEventListener('change', configure);
 void configure();
 document.addEventListener('astro:before-swap', () => {
  generation++;
  cleanup?.();
  enabled.removeEventListener('change', configure);
 }, { once: true });
}

function createRenderer(canvas: HTMLCanvasElement, hero: HTMLElement, image: HTMLImageElement, maps: HTMLImageElement[]) {
 const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false, depth: false, stencil: false });
 if (!gl) throw new Error('WebGL unavailable');
 const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
 const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
 const program = gl.createProgram();
 if (!program) throw new Error('Cannot create pomegranate program');
 gl.attachShader(program, vertex);
 gl.attachShader(program, fragment);
 gl.linkProgram(program);
 gl.deleteShader(vertex);
 gl.deleteShader(fragment);
 if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
  gl.deleteProgram(program);
  throw new Error('Cannot link pomegranate shader');
 }
 gl.useProgram(program);
 const buffer = gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
 gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
 const position = gl.getAttribLocation(program, 'a_position');
 gl.enableVertexAttribArray(position);
 gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
 const textureNames = ['u_photo', 'u_normal', 'u_depth', 'u_material'];
 const textures = [image, ...maps, createSeedMaterial()].map((frame, index) => {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + index);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program, textureNames[index]), index);
  return texture;
 });
 const uniforms = Object.fromEntries(['u_resolution','u_crop','u_direction','u_activity'].map(name => [name, gl.getUniformLocation(program, name)]));

 let width = 1, height = 1;
 let targetDirection = 0;
 let motion = { value: 0, velocity: 0 };
 let targetActivity = 0, activity = 0;
 let frame = 0, lastTime = 0, visible = true, lost = false, disposed = false;
 let measuredFrames = 0, longestFrame = 0;
 const draw = (time: number) => {
  frame = 0;
  if (disposed || lost || !visible || document.hidden) return;
  const elapsed = (time - lastTime) / 1000;
  const dt = Math.min(elapsed, .05);
  lastTime = time;
  motion = stepLight(motion, targetDirection, dt);
  activity += (targetActivity - activity) * (1 - Math.exp(-dt * 7));
  gl.uniform1f(uniforms.u_direction, motion.value);
  gl.uniform1f(uniforms.u_activity, activity);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  if (import.meta.env.DEV) {
   // Read-only QA signals in dev; Vite removes this block from the production build.
   measuredFrames++;
   longestFrame = Math.max(longestFrame, elapsed * 1000);
   canvas.dataset.lightAngle = motion.value.toFixed(5);
   canvas.dataset.lightVelocity = motion.velocity.toFixed(5);
   canvas.dataset.renderedFrames = String(measuredFrames);
   canvas.dataset.longestFrameMs = longestFrame.toFixed(1);
  }
  if (!lightSettled(motion, targetDirection) || Math.abs(targetActivity - activity) > .0001) schedule(true);
 };
 const schedule = (continuing = false) => {
  if (!frame && !disposed && !lost && visible && !document.hidden) {
   if (!continuing) lastTime = performance.now();
   frame = requestAnimationFrame(draw);
  }
 };
 const resize = () => {
  const bounds = hero.getBoundingClientRect();
  width = bounds.width;
  height = bounds.height;
  const dpr = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(1400000 / (width * height)));
  const pixelWidth = Math.max(1, Math.round(width * dpr));
  const pixelHeight = Math.max(1, Math.round(height * dpr));
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
   canvas.width = pixelWidth;
   canvas.height = pixelHeight;
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(uniforms.u_resolution, width, height);
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const renderedWidth = image.naturalWidth * scale, renderedHeight = image.naturalHeight * scale;
  const [px, py] = getComputedStyle(image).objectPosition.split(' ').map(value => parseFloat(value) / 100);
  gl.uniform4f(uniforms.u_crop, (width - renderedWidth) * px, (height - renderedHeight) * py, renderedWidth, renderedHeight);
  schedule();
 };
 const move = (event: PointerEvent) => {
  if (event.pointerType === 'touch') return;
  const bounds = hero.getBoundingClientRect();
  targetDirection = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / width - .5) / .4));
  targetActivity = 1;
  schedule();
 };
 const leave = () => { targetDirection = 0; targetActivity = 0; schedule(); };
 const observer = new ResizeObserver(resize);
 observer.observe(hero);
 const intersection = new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (!visible) { targetActivity = activity = 0; }
  else schedule();
 });
 intersection.observe(hero);
 const visibility = () => {
  if (document.hidden) targetActivity = activity = 0;
  else schedule();
 };
 const contextLost = (event: Event) => {
  event.preventDefault();
  lost = true;
  canvas.dataset.state = 'fallback';
  cancelAnimationFrame(frame);
  frame = 0;
 };
 // Leave the static photo visible after context loss; a page reload can reinitialise WebGL.
 canvas.addEventListener('webglcontextlost', contextLost);
 hero.addEventListener('pointermove', move, { passive: true });
 hero.addEventListener('pointerleave', leave);
 document.addEventListener('visibilitychange', visibility);
 resize();
 canvas.dataset.state = 'ready';

 return () => {
  disposed = true;
  cancelAnimationFrame(frame);
  observer.disconnect();
  intersection.disconnect();
  hero.removeEventListener('pointermove', move);
  hero.removeEventListener('pointerleave', leave);
  document.removeEventListener('visibilitychange', visibility);
  canvas.removeEventListener('webglcontextlost', contextLost);
  if (!lost) {
   gl.clearColor(0, 0, 0, 0);
   gl.clear(gl.COLOR_BUFFER_BIT);
   textures.forEach(texture => gl.deleteTexture(texture));
   gl.deleteBuffer(buffer);
   gl.deleteProgram(program);
  }
 };
}
