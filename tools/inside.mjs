// Look for a surface seen from inside it, using only what reached the graphics card.
// Runs in look.html with the picture reader from browser.mjs.
export function inside(picture) {
  const { gl, state } = game.card;
  const enable = gl.enable.bind(gl), draw = gl.drawElements.bind(gl);
  let check = false, strips = 0;
  gl.enable = what => check && what === gl.CULL_FACE ? gl.disable(what) : enable(what);
  // Utah's ground is drawn from both sides. Take the back out of the second picture.
  // Each strip begins with a corner on the floor of the valley. Separate it from the
  // fins (wound in both directions), the stones, and the leaves on the same mesh.
  const ground = new Map();
  function mesa(first) {
    if (!ground.has(first)) {
      const index = new Uint32Array(1), point = new Float32Array(4);
      gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, first, index);
      gl.bindBuffer(gl.COPY_READ_BUFFER, gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING));
      gl.getBufferSubData(gl.COPY_READ_BUFFER, index[0] * gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_STRIDE), point);
      gl.bindBuffer(gl.COPY_READ_BUFFER, null);
      ground.set(first, point[1] === 115 && point[3] === 0);
    }
    return ground.get(first);
  }
  gl.drawElements = (mode, count, type, first) => {
    if (!check || state.program.name !== 'body' || !mesa(first)) return draw(mode, count, type, first);
    strips++;
    enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    draw(mode, count, type, first);
    gl.disable(gl.CULL_FACE);
  };
  return () => {
    const a = picture();
    check = true;
    const b = picture();
    check = false;
    let open = 0, rays = 0;
    for (let j = 2; j < a.h - 2; j += 5) for (let i = 2; i < a.w - 2; i += 5) {
      const d = a.at(i, j), e = b.at(i, j);
      if (Math.min(d, e) < 12 && Math.abs(e - d) > 0.25) open++;
      rays++;
    }
    return { open, rays, strips };
  };
}
