import { useEffect, useRef } from "react";
import "./SaturnScene.css";

const vertexShader = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const fragmentShader = `
precision highp float;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
varying vec2 vUv;

float hash31(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
}
float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
  float x00 = mix(n000, n100, f.x);
  float x10 = mix(n010, n110, f.x);
  float x01 = mix(n001, n101, f.x);
  float x11 = mix(n011, n111, f.x);
  return mix(mix(x00, x10, f.y), mix(x01, x11, f.y), f.z);
}
float fbm(vec3 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += noise3(p) * amplitude;
    p *= 2.03;
    amplitude *= 0.48;
  }
  return value;
}
vec3 rotateY(vec3 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
}
vec3 backgroundColor(vec2 uv) {
  float haze = fbm(vec3(uv * vec2(2.2, 1.6) + vec2(1.4, 2.0), 0.13));
  float cloud = smoothstep(0.25, 0.92, haze);
  vec3 bg = mix(vec3(0.004, 0.009, 0.021), vec3(0.017, 0.014, 0.038), cloud);
  float purpleMist = exp(-dot((uv - vec2(-0.46, 0.28)) * vec2(1.15, 1.7), (uv - vec2(-0.46, 0.28)) * vec2(1.15, 1.7)) * 2.8);
  float goldMist = exp(-dot((uv - vec2(0.42, -0.2)) * vec2(1.3, 1.9), (uv - vec2(0.42, -0.2)) * vec2(1.3, 1.9)) * 3.4);
  bg += vec3(0.11, 0.055, 0.22) * purpleMist * 0.22;
  bg += vec3(0.17, 0.087, 0.025) * goldMist * 0.14;
  return bg;
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  vec3 color = backgroundColor(uv);

  vec2 starGrid = uv * vec2(88.0, 62.0);
  vec2 starCell = floor(starGrid);
  vec2 starLocal = fract(starGrid) - 0.5;
  float starSeed = hash21(starCell);
  vec2 starOffset = vec2(hash21(starCell + 7.1), hash21(starCell + 19.7)) * 0.66 - 0.33;
  float starShape = 1.0 - smoothstep(0.008, 0.035, length(starLocal - starOffset));
  float star = step(0.986, starSeed) * starShape;
  float twinkle = 0.48 + 0.52 * sin(uTime * (1.4 + starSeed * 3.0) + starSeed * 70.0);
  color += vec3(0.56, 0.66, 0.95) * star * twinkle * 0.9;

  vec3 rayOrigin = vec3(uPointer.x * 0.13, uPointer.y * 0.10, 3.45);
  vec3 rayDirection = normalize(vec3(uv.x * 1.20, uv.y * 1.12, -2.85));
  vec3 lightDirection = normalize(vec3(-0.62, 0.54, 0.92));

  // Volumetric gas giant: the sphere is ray-intersected and shaded per pixel.
  float sphereB = dot(rayOrigin, rayDirection);
  float sphereH = sphereB * sphereB - dot(rayOrigin, rayOrigin) + 0.70 * 0.70;
  float sphereT = 1.0e5;
  vec3 sphereColor = vec3(0.0);
  if (sphereH > 0.0) {
    sphereT = -sphereB - sqrt(sphereH);
    if (sphereT > 0.0) {
      vec3 hit = rayOrigin + rayDirection * sphereT;
      vec3 normal = normalize(hit);
      vec3 localNormal = rotateY(normal, -uTime * 0.105);
      float latitude = asin(clamp(localNormal.y, -1.0, 1.0));
      float longitude = atan(localNormal.z, localNormal.x);
      float cloudA = fbm(localNormal * vec3(3.0, 10.0, 3.0) + vec3(0.0, uTime * 0.025, 0.0));
      float cloudB = noise3(localNormal * 17.0 + vec3(uTime * 0.018, 2.0, 0.0));
      float warp = (cloudA - 0.48) * 0.14 + sin(longitude * 3.2 + uTime * 0.06) * 0.026;
      float bandWave = sin((latitude + warp) * 57.0 + cloudB * 2.7 + sin(longitude * 5.0) * 0.22);
      float bands = smoothstep(-0.58, 0.62, bandWave);
      float fineCloud = fbm(localNormal * 29.0 + vec3(0.0, uTime * 0.015, 0.0));
      vec3 deepOchre = vec3(0.24, 0.105, 0.058);
      vec3 warmAmber = vec3(0.67, 0.335, 0.135);
      vec3 paleGold = vec3(0.91, 0.68, 0.39);
      vec3 cream = vec3(1.00, 0.83, 0.59);
      vec3 beltA = mix(deepOchre, warmAmber, smoothstep(0.12, 0.90, bands));
      vec3 beltB = mix(paleGold, cream, smoothstep(0.16, 0.84, fineCloud));
      sphereColor = mix(beltA, beltB, smoothstep(0.28, 0.72, bands));
      float stormBand = exp(-pow((latitude + 0.20 + 0.035 * sin(longitude * 2.0)) * 14.0, 2.0));
      sphereColor = mix(sphereColor, vec3(0.78, 0.39, 0.18), stormBand * 0.45);

      float diffuse = max(dot(normal, lightDirection), 0.0);
      float nightSide = smoothstep(-0.24, 0.30, dot(normal, lightDirection));
      float specular = pow(max(dot(reflect(-lightDirection, normal), -rayDirection), 0.0), 29.0);
      float rim = pow(1.0 - max(dot(normal, -rayDirection), 0.0), 3.5);
      sphereColor *= 0.14 + diffuse * 1.05;
      sphereColor *= mix(0.42, 1.0, nightSide);
      sphereColor += vec3(1.0, 0.72, 0.42) * specular * 0.28;
      sphereColor += vec3(0.56, 0.48, 0.94) * rim * 0.22;
      sphereColor += vec3(0.90, 0.52, 0.20) * pow(rim, 2.0) * 0.10;
    }
  }

  // Tilted ring plane with fine ringlets, dark divisions and moving ice glints.
  vec3 ringNormal = normalize(vec3(0.0, 0.47, 0.883));
  vec3 ringV = normalize(vec3(0.0, 0.883, -0.47));
  float ringDenom = dot(rayDirection, ringNormal);
  float ringT = 1.0e5;
  float ringAlpha = 0.0;
  vec3 ringColor = vec3(0.0);
  if (abs(ringDenom) > 0.0001) {
    ringT = -dot(rayOrigin, ringNormal) / ringDenom;
    if (ringT > 0.0) {
      vec3 ringHit = rayOrigin + rayDirection * ringT;
      float ringU = dot(ringHit, vec3(1.0, 0.0, 0.0));
      float ringVCoord = dot(ringHit, ringV);
      float ringRadius = length(vec2(ringU, ringVCoord));
      float ringMask = smoothstep(0.735, 0.805, ringRadius) * (1.0 - smoothstep(1.235, 1.285, ringRadius));
      float ringStripes = 0.5 + 0.5 * sin(ringRadius * 460.0 + sin(ringRadius * 31.0 + uTime * 0.09) * 4.0 + uTime * 0.10);
      float ringNoise = noise3(vec3(ringU * 62.0, ringVCoord * 62.0, uTime * 0.055));
      float cassiniGap = exp(-pow((ringRadius - 1.075) * 88.0, 2.0));
      float innerGap = exp(-pow((ringRadius - 0.91) * 120.0, 2.0));
      float density = (0.27 + ringStripes * 0.44 + ringNoise * 0.20);
      density *= 1.0 - cassiniGap * 0.89;
      density *= 1.0 - innerGap * 0.46;
      float edgeFade = smoothstep(0.735, 0.84, ringRadius) * (1.0 - smoothstep(1.18, 1.285, ringRadius));
      float ringLight = 0.42 + 0.58 * abs(dot(ringNormal, lightDirection));
      vec3 darkRing = vec3(0.16, 0.095, 0.055);
      vec3 brightRing = vec3(0.88, 0.60, 0.32);
      ringColor = mix(darkRing, brightRing, smoothstep(0.08, 0.94, ringStripes + ringNoise * 0.16));
      ringColor *= ringLight * (0.72 + ringNoise * 0.38);
      float iceFleck = smoothstep(0.86, 0.99, noise3(vec3(ringU * 220.0, ringVCoord * 220.0, 1.4)));
      ringColor += vec3(0.92, 0.76, 0.54) * iceFleck * 0.30;
      ringAlpha = ringMask * edgeFade * density * 0.94;
    }
  }

  if (sphereT < 1.0e4) {
    color = sphereColor;
    if (ringT < sphereT && ringAlpha > 0.0) {
      color = mix(color, ringColor, ringAlpha);
    }
  } else if (ringAlpha > 0.0) {
    color = mix(color, ringColor, ringAlpha);
  }

  float vignette = 1.0 - smoothstep(0.52, 1.28, length(uv * vec2(0.92, 1.15)));
  color *= 0.68 + vignette * 0.32;
  color = pow(max(color, 0.0), vec3(0.92));
  gl_FragColor = vec4(color, 1.0);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to create shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message || "Shader compilation failed");
  }
  return shader;
}

export default function SaturnScene() {
  const canvasRef = useRef(null);
  const stageRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const interactionRoot = stage?.parentElement;
    if (!canvas || !stage || !interactionRoot) return undefined;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: true,
      powerPreference: "high-performance",
    }) || canvas.getContext("experimental-webgl");

    if (!gl) {
      stage.classList.add("saturn-webgl-fallback");
      return undefined;
    }

    let program;
    let animationFrame = 0;
    let visible = true;
    let lastTime = 0;
    let elapsed = 0;
    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    try {
      const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShader);
      const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader);
      program = gl.createProgram();
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || "Program link failed");
      }
    } catch (error) {
      console.error("Saturn WebGL error:", error);
      stage.classList.add("saturn-webgl-fallback");
      return undefined;
    }

    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const position = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const resolutionLocation = gl.getUniformLocation(program, "uResolution");
    const pointerLocation = gl.getUniformLocation(program, "uPointer");
    const timeLocation = gl.getUniformLocation(program, "uTime");

    const resize = () => {
      const rect = interactionRoot.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.15 : 1.55);
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    const onPointerMove = (event) => {
      const rect = stage.getBoundingClientRect();
      pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = (0.5 - (event.clientY - rect.top) / rect.height) * 2;
      pointerX = Math.max(-1, Math.min(1, pointerX));
      pointerY = Math.max(-1, Math.min(1, pointerY));
    };
    const onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };

    interactionRoot.addEventListener("pointermove", onPointerMove, { passive: true });
    interactionRoot.addEventListener("pointerleave", onPointerLeave, { passive: true });
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    resize();

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !animationFrame) {
        lastTime = 0;
        animationFrame = requestAnimationFrame(render);
      } else if (!visible && animationFrame) {
        cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
    }, { threshold: 0.01 });
    intersectionObserver.observe(interactionRoot);

    function render(timestamp) {
      if (!visible) {
        animationFrame = 0;
        return;
      }
      if (!lastTime) lastTime = timestamp;
      const delta = Math.min((timestamp - lastTime) / 1000, 0.04);
      lastTime = timestamp;
      if (!reducedMotion) elapsed += delta;

      smoothX += (pointerX - smoothX) * 0.045;
      smoothY += (pointerY - smoothY) * 0.045;
      gl.useProgram(program);
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      gl.uniform2f(pointerLocation, smoothX, smoothY);
      gl.uniform1f(timeLocation, elapsed);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      animationFrame = requestAnimationFrame(render);
    }

    animationFrame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      interactionRoot.removeEventListener("pointermove", onPointerMove);
      interactionRoot.removeEventListener("pointerleave", onPointerLeave);
      if (program) gl.deleteProgram(program);
      if (buffer) gl.deleteBuffer(buffer);
    };
  }, []);

  return (
    <div className="saturn-renderer" ref={stageRef} aria-hidden="true">
      <canvas className="saturn-renderer-canvas" ref={canvasRef} />
    </div>
  );
}
