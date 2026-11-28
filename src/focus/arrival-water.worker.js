self.onmessage = ({ data }) => paintWater(data.canvas, data.width, data.height);

function paintWater(canvas, initialWidth, initialHeight) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, depth: false, antialias: false });
  if (!gl) return;
  const program = gl.createProgram();
  const vertex = `#version 300 es
    precision highp float;
    layout(location=0) in vec2 uv;
    layout(location=1) in vec3 disturbance;
    uniform vec2 size;
    uniform float time;
    uniform bool ambient;
    out vec4 waterLight;
    float surface(vec2 p){
      float across = dot(p,vec2(.94,.342));
      float along = dot(p,vec2(-.342,.94));
      float bend = .75*sin(2.7*along + .33*time) + .48*sin(4.3*along + 1.8*across - .21*time);
      float phase = 6.1*across + bend - .64*time;
      return .55*sin(phase) + .16*sin(2.*phase + .6) + .09*sin(10.*along - .51*time + sin(phase));
    }
    void main(){
      vec2 p=(uv-.5)*size/610.;
      vec2 e=vec2(.012,0.);
      vec2 slope=vec2(surface(p+e)-surface(p-e),surface(p+e.yx)-surface(p-e.yx))/.024;
      slope = slope*.12 + disturbance.yz*2.4;
      vec3 n=normalize(vec3(-slope,1.));
      float crest=pow(max(dot(n,normalize(vec3(-.30,.16,1.))),0.),22.);
      float lift=.18*(crest-.32)+.043*surface(p)+.065*disturbance.x;
      if (!ambient) lift = .55*disturbance.y - .3*disturbance.z + .18*disturbance.x;
      float alpha=min(.24,abs(lift)*1.65);
      vec3 tint=mix(vec3(.18,.34,.30),vec3(.99,1.,.95),step(0.,lift));
      waterLight=vec4(tint*alpha,alpha);
      gl_Position=vec4(uv.x*2.-1.,1.-uv.y*2.,0.,1.);
    }`;
  const fragment = `#version 300 es
    precision mediump float;
    in vec4 waterLight;
    out vec4 color;
    void main(){color=waterLight;}`;
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    gl.attachShader(program, shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return self.close();
  }
  gl.useProgram(program);
  const coordBuffer = gl.createBuffer(), waveBuffer = gl.createBuffer(), indexBuffer = gl.createBuffer();
  const size = gl.getUniformLocation(program,'size'), time = gl.getUniformLocation(program,'time');
  let cols, rows, indexCount, heights, older, packed, spacing, pendingResize = true;
  let previousPointer = null, lastDraw = 0, simulationTime = 0, remainder = 0, rippleUntil = 0;
  let w = initialWidth, h = initialHeight;
  function resize() {
    spacing = Math.max(12, w/144, h/100);
    cols = Math.ceil(w/spacing)+1; rows = Math.ceil(h/spacing)+1;
    const count = cols*rows, coords = new Float32Array(2*count);
    packed = new Float32Array(3*count); heights = new Float32Array(count); older = new Float32Array(count);
    const indices = new Uint16Array(6*(cols-1)*(rows-1));
    let j=0;
    for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
      const i=y*cols+x;
      coords[2*i]=x/(cols-1);coords[2*i+1]=y/(rows-1);
      if(x<cols-1 && y<rows-1){
        indices[j++]=i;indices[j++]=i+1;indices[j++]=i+cols;
        indices[j++]=i+1;indices[j++]=i+cols+1;indices[j++]=i+cols;
      }
    }
    indexCount=indices.length;
    canvas.width=Math.max(1,Math.round(w*.42));canvas.height=Math.max(1,Math.round(h*.42));
    gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(size,w,h);
    gl.bindBuffer(gl.ARRAY_BUFFER,coordBuffer);gl.bufferData(gl.ARRAY_BUFFER,coords,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,waveBuffer);gl.bufferData(gl.ARRAY_BUFFER,packed,gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    pendingResize=false;
  }
  function disturb(event) {
    if (!heights) return;
    const x=event.clientX*(cols-1)/w, y=event.clientY*(rows-1)/h;
    const old=previousPointer;previousPointer={x,y};
    if(!old && event.type!=='pointerdown') return;
    const dx=x-(old?.x??x),dy=y-(old?.y??y);
    const distance=Math.hypot(dx,dy);
    const strength=event.type==='pointerdown'?.14:Math.min(.09,distance*.028);
    const radius=50/spacing, steps=Math.min(12,Math.max(1,Math.ceil(distance/radius)));
    for(let k=1;k<=steps;k++){
      const px=x-dx*(1-k/steps),py=y-dy*(1-k/steps);
      for(let b=Math.max(1,Math.floor(py-radius));b<=Math.min(rows-2,py+radius);b++)
        for(let a=Math.max(1,Math.floor(px-radius));a<=Math.min(cols-2,px+radius);a++){
          const falloff=Math.max(0,1-((a-px)**2+(b-py)**2)/(radius*radius));
          older[b*cols+a]+=strength*falloff*falloff;
        }
    }
    rippleUntil=performance.now()+4500;
  }
  function step() {
    for(let y=1;y<rows-1;y++) for(let x=1;x<cols-1;x++){
      const i=y*cols+x, h=heights[i];
      const curvature=heights[i-1]+heights[i+1]+heights[i-cols]+heights[i+cols]-4*h;
      older[i]=h+(h-older[i])*.973+.32*curvature;
    }
    [older,heights]=[heights,older];
  }
  const ambient = gl.getUniformLocation(program, 'ambient');
  let docked = false;
  let visible = true;
  self.onmessage = ({ data }) => {
    switch (data.type) {
      case 'docked':
        docked = true; gl.uniform1i(ambient, 1); previousPointer = null; break;
      case 'resize':
        w = data.width; h = data.height; pendingResize = true; break;
      case 'visibility':
        visible = data.visible; break;
      case 'pointerleave':
        previousPointer = null; break;
      default:
        disturb(data);
    }
  };
  let wasRippling=false;
  function draw(now){
    requestAnimationFrame(draw);
    if (!visible || gl.isContextLost()) return;
    // Keep the idle wash inexpensive; update the disturbed surface at display cadence.
    const interval = now < rippleUntil ? 15 : 40;
    if (now - lastDraw < interval) return;
    const dt=Math.min(50,now-lastDraw);lastDraw=now;simulationTime+=dt*.00065;
    if(pendingResize)resize();
    if (!docked && !wasRippling && now >= rippleUntil) return;
    if(now<rippleUntil){
      remainder+=dt;while(remainder>=1000/60){step();remainder-=1000/60;}
      for(let y=1;y<rows-1;y++)for(let x=1;x<cols-1;x++){
        const i=y*cols+x;packed[3*i]=heights[i];packed[3*i+1]=(heights[i+1]-heights[i-1])*.5;packed[3*i+2]=(heights[i+cols]-heights[i-cols])*.5;
      }
      gl.bufferSubData(gl.ARRAY_BUFFER,0,packed);wasRippling=true;
    }else if(wasRippling){
      heights.fill(0);older.fill(0);packed.fill(0);gl.bufferSubData(gl.ARRAY_BUFFER,0,packed);wasRippling=false;
    }
    gl.uniform1f(time,simulationTime);gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_SHORT,0);
  }
  requestAnimationFrame(draw);
}
