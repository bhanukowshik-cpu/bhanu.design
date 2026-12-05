import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

// One smoke field for every loop: domain-warped noise that drifts on a circle, so frame 0 == frame N (seamless loop).
// Dark fields gather into one luminous mass behind the subject; light fields are a few wide colour bands. Fine grain on top.
export type Pal = { c: [number, number, number][]; dark: boolean; mass?: [number, number] };
export const PAL: Record<string, Pal> = {
  live: { c: [[0.005, 0.02, 0.015], [0, 0.3, 0.19], [0.05, 0.62, 0.4], [0.4, 1, 0.75]], dark: true, mass: [0.5, 0.42] },
  studio: { c: [[0.004, 0.06, 0.04], [0.0, 0.36, 0.23], [0.06, 0.6, 0.4], [0.5, 1, 0.8]], dark: true, mass: [0.5, 0.5] },
  stressie: { c: [[0.8, 0.74, 0.97], [1, 0.82, 0.72], [0.72, 0.7, 0.98], [1, 0.95, 0.9]], dark: false },
  analytics: { c: [[0.78, 0.89, 0.83], [0.92, 0.97, 0.94], [0.66, 0.84, 0.75], [1, 1, 1]], dark: false },
  fog: { c: [[0.7, 0.76, 0.82], [0.84, 0.87, 0.9], [0.91, 0.92, 0.93], [0.98, 0.96, 0.93]], dark: false },
};

const FS = `precision highp float;uniform vec2 R;uniform float A,G;uniform vec3 C0,C1,C2,C3;uniform float D;uniform vec2 M;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/R;uv.y=1.-uv.y;vec2 p=(gl_FragCoord.xy-.5*R)/R.y*.85;
 vec2 o=vec2(cos(A),sin(A))*.55, o2=vec2(cos(A+2.1),sin(A+2.1))*.45;
 vec2 q=vec2(fbm(p+o),fbm(p+vec2(5.2,1.3)+o2));
 vec2 r=vec2(fbm(p+2.2*q+vec2(1.7,9.2)+o2*.8),fbm(p+2.2*q+vec2(8.3,2.8)-o*.6));
 float f=fbm(p+1.8*r);vec3 c;
 if(D>.5){float mass=exp(-pow(length((uv-M)*vec2(1.2,1.7)),2.)*1.8);float s=smoothstep(.22,.8,f)*(.3+1.15*mass);
  c=mix(C0,C1*1.8,s);c=mix(c,C2,smoothstep(.5,.9,f)*mass*.85);c+=C3*mass*mass*.05;c*=1.-.6*pow(length(uv-.5)*1.3,2.4);}
 else{float a=fbm(p*.5+q*1.1+o*.5),b=fbm(p*.42+r*.9+vec2(3.,0.)+o2*.5);
  c=mix(C0,C1,smoothstep(.35,.62,a));c=mix(c,C2,smoothstep(.40,.6,b));c=mix(c,C3,smoothstep(.55,.75,a*b*1.9)*.5);}
 c+=(h(gl_FragCoord.xy+G)-.5)*.022;gl_FragColor=vec4(c,1);}`;
const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}";

export const Smoke = ({ pal }: { pal: Pal }) => {
  const f = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const st = useRef<{ gl: WebGLRenderingContext; u: Record<string, WebGLUniformLocation | null> } | null>(null);
  useLayoutEffect(() => {
    const cv = ref.current!;
    if (!st.current) {
      const gl = cv.getContext("webgl", { preserveDrawingBuffer: true })!;
      const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || "shader"); return o; };
      const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const al = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
      const u: Record<string, WebGLUniformLocation | null> = {};
      ["R", "A", "G", "C0", "C1", "C2", "C3", "D", "M"].forEach((k) => (u[k] = gl.getUniformLocation(pr, k)));
      st.current = { gl, u };
    }
    const { gl, u } = st.current;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(u.R, width, height);
    gl.uniform1f(u.A, (f / durationInFrames) * Math.PI * 2);
    gl.uniform1f(u.G, (f % 97) * 13.37);
    pal.c.forEach((col, i) => gl.uniform3fv(u["C" + i], col));
    gl.uniform1f(u.D, pal.dark ? 1 : 0);
    gl.uniform2fv(u.M, pal.mass || [0.5, 0.5]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }, [f, width, height, durationInFrames, pal]);
  return (
    <AbsoluteFill>
      <canvas ref={ref} width={width} height={height} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
