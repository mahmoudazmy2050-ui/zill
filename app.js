/* ظِلّ — صفحة قطعة واحدة، القطعة معلّقة في الغرفة وبتتحرك زي القماش */
(function () {
  'use strict';
  var Z = window.ZIMG || {};

  var PRODUCTOS = [
    { idx:'01', cat:'خارجي', name:'جاكيت بسحّاب', price:'3,200', cur:'ج.م',
      desc:'كانفاس أسود مغسول، رقبة واقفة، جيوب صدر بسحّاب. اسم ظِلّ على الصدر، والنجمة الكروم على الضهر.',
      fab:'كانفاس قطن ١٠٠٪، ١٢ أونصة', fit:'واسعة، بتقع على الوسط', care:'غسيل بارد مقلوب، تنشيف بالتعليق',
      front:Z.jacketF, back:Z.jacketB, aspect:1100/892 },
    { idx:'02', cat:'دنيم', name:'جينز مستقيم', price:'1,850', cur:'ج.م',
      desc:'دنيم أسود مغسول، قَصّة مستقيمة من الوسط لحد الكعب، والنجمة الكروم على الفخذ.',
      fab:'دنيم قطن ١٠٠٪، ١٣.٥ أونصة', fit:'مستقيم، عالي عند الوسط', care:'غسيل مقلوب، بارد، تنشيف بالتعليق',
      front:Z.jeansF, back:Z.jeansB, aspect:758/1400 },
    { idx:'03', cat:'تيشيرتات', name:'تيشيرت شعار', price:'650', cur:'ج.م',
      desc:'قطن مغسول تقيل، قَصّة واسعة، شعار ظِلّ مطبوع على الصدر.',
      fab:'قطن ١٠٠٪، ٢٦٠ جرام', fit:'واسعة، كتف مسدول', care:'غسيل بارد مقلوب، ممنوع المكواة على الشعار',
      front:Z.teeF, back:Z.teeB, aspect:1100/921 }
  ];
  var TALLAS = ['XS','S','M','L','XL'];

  /* إطار الصورة: نسبة إحداثيات الإطار الذهبي في الصورة نفسها */
  var FOTO = {
    d: { src:Z.bgd, w:2400, h:1340, x0:0.3396, x1:0.6628, yt:0.2572, yb:0.8740 },
    m: { src:Z.bgm, w:670,  h:1200, x0:0.1904, x1:0.7992, yt:0.3452, yb:0.7812 }
  };

  var $ = function (s) { return document.querySelector(s); };
  var clamp = function (v,a,b) { return v<a?a:v>b?b:v; };
  var lerp = function (a,b,t) { return a+(b-a)*t; };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var layout = { railTop:0, railH:0, railW:0, cx:0, clothTop:0, clothH:0, isMobile:false, s:1 };

  function medir() {
    var vw = innerWidth, vh = innerHeight;
    var mob = vw < 900;
    var f = mob ? FOTO.m : FOTO.d;
    var railTop = mob ? 0.245*vh : 0.200*vh;
    var railH   = mob ? 0.600*vh : 0.920*vh;
    var cx      = mob ? 0.5*vw : 0.42*vw;
    var rwN = (f.x1 - f.x0), rhN = (f.yb - f.yt);
    var s = railH / (rhN * f.h);              /* px لكل بكسل من الصورة */
    var xm = (f.x0 + f.x1) / 2;
    var ox = cx + xm * f.w * s;               /* الصورة مقلوبة أفقيًا */
    var oy = railTop - f.yt * f.h * s;
    var img = $('#bgimg');
    img.src = f.src;
    img.style.width = (f.w * s) + 'px';
    img.style.height = (f.h * s) + 'px';
    img.style.transform = 'translate(' + ox.toFixed(2) + 'px,' + oy.toFixed(2) + 'px) scaleX(-1)';
    layout.railTop = railTop;
    layout.railH = railH;
    layout.railW = rwN * f.w * s;
    layout.cx = cx;
    layout.isMobile = mob;
    layout.s = s;
    layout.clothH = railH * (mob ? 0.53 : 0.56);
    layout.clothTop = railTop + railH * (mob ? 0.055 : 0.058);
    var r = document.documentElement.style;
    r.setProperty('--fcx', cx.toFixed(1) + 'px');
    r.setProperty('--ftop', railTop.toFixed(1) + 'px');
    ajustarPista();
  }

  /* مسافة تلميح السحب: تحت القطعة، وفوق بطاقة المنتج على الموبايل */
  function ajustarPista() {
    var vh = innerHeight, mob = layout.isMobile;
    var gap = Math.max(18, vh - (layout.clothTop + layout.clothH) - (mob ? 12 : 20));
    var ficha = $('.ficha');
    if (ficha) {
      var ft = ficha.getBoundingClientRect().top;
      if (ft > 0) gap = Math.max(gap, vh - ft + 12);
    }
    document.documentElement.style.setProperty('--fhint', gap.toFixed(0) + 'px');
  }

  /* ---------- قماش: محاكاة فيرليه على شبكة ---------- */
  function Cloth(aspect, mob) {
    var nx = this.NX = mob ? 30 : 40;
    var ny = this.NY = mob ? 34 : 44;
    var n = this.n = nx * ny, i, j, a, b;
    this.pos = new Float32Array(n * 3);
    this.old = new Float32Array(n * 3);
    this.pin = new Uint8Array(n);
    this.const = []; this.rest = null;
    this.aspect = aspect; this.w = 1; this.h = 1; this.top = 0; this.left = 0;
    var ix = function (x, y) { return y * nx + x; };
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      a = ix(i, j);
      if (i < nx - 1) this.const.push([a, ix(i+1, j), 1]);
      if (j < ny - 1) this.const.push([a, ix(i, j+1), 1]);
      if (i < nx - 1 && j < ny - 1) { this.const.push([a, ix(i+1, j+1), .8]); this.const.push([ix(i+1, j), ix(i, j+1), .8]); }
      if (i < nx - 2) this.const.push([a, ix(i+2, j), .3]);
      if (j < ny - 2) this.const.push([a, ix(i, j+2), .3]);
    }
    var c0 = Math.round(nx * .45), c1 = Math.round(nx * .55);
    for (i = c0; i <= c1; i++) { this.pin[ix(i, 0)] = 1; this.pin[ix(i, 1)] = 1; }
    this.pinIdx = ix(Math.round(nx / 2), 0);
    this.hanger = [
      [ix(c0, 0), ix(Math.round(nx * .22), 1), 0.9],
      [ix(c1, 0), ix(Math.round(nx * .78), 1), 0.9],
      [ix(Math.round(nx / 2), 0), ix(Math.round(nx * .30), Math.round(ny * .09)), 0.62],
      [ix(Math.round(nx / 2), 0), ix(Math.round(nx * .70), Math.round(ny * .09)), 0.62]
    ];
  }
  Cloth.prototype.setSize = function (h) {
    this.h = h; this.w = h * this.aspect;
    var nx = this.NX, ny = this.NY, i, j, k, x, y;
    this.left = layout.cx - this.w / 2;
    this.top = layout.clothTop;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      k = (j * nx + i) * 3;
      x = this.left + this.w * (i / (nx - 1));
      y = this.top + this.h * (j / (ny - 1));
      this.pos[k] = this.old[k] = x;
      this.pos[k+1] = this.old[k+1] = y;
      this.pos[k+2] = this.old[k+2] = 0;
    }
    this.rest = new Float32Array(this.const.length);
    for (i = 0; i < this.const.length; i++) {
      var c = this.const[i];
      this.rest[i] = Math.hypot(this.pos[c[0]*3] - this.pos[c[1]*3], this.pos[c[0]*3+1] - this.pos[c[1]*3+1]);
    }
  };
  Cloth.prototype.impulse = function (fx, fy, s) {
    var nx = this.NX, ny = this.NY, k, f;
    for (var j = 1; j < ny; j++) for (var i = 0; i < nx; i++) {
      var a = j * nx + i; if (this.pin[a]) continue;
      k = a * 3; f = j / (ny - 1);
      this.old[k] -= fx * f * s; this.old[k+1] -= fy * f * s;
    }
  };
  Cloth.prototype.step = function (t, wind) {
    var nx = this.NX, ny = this.NY, k, i, j, a, f, vx, vy, vz, sw;
    var g = this.h * 0.00085, damp = 0.986;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      a = j * nx + i; if (this.pin[a]) continue;
      k = a * 3; f = j / (ny - 1);
      vx = (this.pos[k] - this.old[k]) * damp;
      vy = (this.pos[k+1] - this.old[k+1]) * damp;
      vz = (this.pos[k+2] - this.old[k+2]) * damp;
      this.old[k] = this.pos[k]; this.old[k+1] = this.pos[k+1]; this.old[k+2] = this.pos[k+2];
      sw = wind * (0.25 + f) * this.h * 0.0014;
      this.pos[k]   += vx + sw * Math.sin(t * 1.55 + j * 0.5 + i * 0.18);
      this.pos[k+1] += vy + g * (0.55 + f);
      this.pos[k+2] += vz + sw * Math.cos(t * 1.15 + i * 0.35) * 0.85;
    }
    var all = this.const, hg = this.hanger, c, ia, ib, dx, dy, dz, d, corr, wa, wb, tw, it, q, e, restH;
    for (it = 0; it < 5; it++) {
      for (q = 0; q < all.length; q++) {
        c = all[q]; ia = c[0]*3; ib = c[1]*3;
        wa = this.pin[c[0]] ? 0 : 1; wb = this.pin[c[1]] ? 0 : 1; tw = wa + wb;
        if (!tw) continue;
        dx = this.pos[ib] - this.pos[ia]; dy = this.pos[ib+1] - this.pos[ia+1]; dz = this.pos[ib+2] - this.pos[ia+2];
        d = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1e-6;
        corr = (d - this.rest[q]) / d * c[2] / tw;
        if (wa) { this.pos[ia] += dx*corr; this.pos[ia+1] += dy*corr; this.pos[ia+2] += dz*corr; }
        if (wb) { this.pos[ib] -= dx*corr; this.pos[ib+1] -= dy*corr; this.pos[ib+2] -= dz*corr; }
      }
      for (q = 0; q < hg.length; q++) {
        e = hg[q]; ia = e[0]*3; ib = e[1]*3;
        if (this.pin[e[1]]) continue;
        restH = e[2] * Math.hypot(this.w * .5, this.h * .12);
        dx = this.pos[ib] - this.pos[ia]; dy = this.pos[ib+1] - this.pos[ia+1]; dz = this.pos[ib+2] - this.pos[ia+2];
        d = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1e-6;
        corr = clamp((d - restH) / d, -0.5, 0.5) * 0.5;
        this.pos[ib] -= dx*corr; this.pos[ib+1] -= dy*corr; this.pos[ib+2] -= dz*corr;
      }
    }
  };

  /* ---------- رسم القماش بـ WebGL ---------- */
  var GL = (function () {
    var cv = $('#stage'), gl = cv.getContext('webgl', { alpha:true, antialias:true, premultipliedAlpha:false });
    if (!gl) return null;
    var vs = 'attribute vec3 aPos;attribute vec2 aUV;attribute vec3 aNrm;uniform mat3 uRot;uniform vec2 uPivot;uniform vec2 uRes;uniform float uPersp;varying vec2 vUV;varying vec3 vN;void main(){vec3 p=aPos-vec3(uPivot,0.0);vec3 r=uRot*p;float k=uPersp/max(uPersp+r.z,240.0);vec2 sp=uPivot+r.xy*k;gl_Position=vec4(sp.x/uRes.x*2.0-1.0,1.0-sp.y/uRes.y*2.0,clamp(-r.z*0.002,-0.9,0.9),1.0);vN=uRot*aNrm;vUV=aUV;}';
    var fs = 'precision mediump float;uniform sampler2D uF;uniform sampler2D uB;uniform float uAlpha;varying vec2 vUV;varying vec3 vN;void main(){vec4 tf=texture2D(uF,vUV);vec4 tb=texture2D(uB,vec2(1.0-vUV.x,vUV.y));vec4 tx=gl_FrontFacing?tf:tb;float a=smoothstep(0.42,0.86,tx.a);if(a<0.02)discard;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 L=normalize(vec3(0.34,-0.80,0.50));float diff=max(dot(n,L),0.0);float ao=0.55+0.45*clamp(n.z,0.0,1.0);float sp=pow(max(dot(reflect(-L,n),vec3(0.0,0.0,1.0)),0.0),24.0);vec3 col=tx.rgb*(0.55+0.95*diff)*ao+sp*0.28*tx.rgb;gl_FragColor=vec4(col,a*uAlpha);}';
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(pr, 0, 'aPos'); gl.bindAttribLocation(pr, 1, 'aUV'); gl.bindAttribLocation(pr, 2, 'aNrm');
    gl.linkProgram(pr); gl.useProgram(pr);
    var bPos = gl.createBuffer(), bUV = gl.createBuffer(), bNrm = gl.createBuffer(), bIdx = gl.createBuffer();
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    var U = {
      rot: gl.getUniformLocation(pr, 'uRot'), pivot: gl.getUniformLocation(pr, 'uPivot'),
      res: gl.getUniformLocation(pr, 'uRes'), persp: gl.getUniformLocation(pr, 'uPersp'),
      f: gl.getUniformLocation(pr, 'uF'), b: gl.getUniformLocation(pr, 'uB'),
      alpha: gl.getUniformLocation(pr, 'uAlpha')
    };
    gl.uniform1f(U.persp, 1500.0);
    gl.uniform1i(U.f, 0); gl.uniform1i(U.b, 1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
    function tex(img) {
      var t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    return { gl:gl, cv:cv, bPos:bPos, bUV:bUV, bNrm:bNrm, bIdx:bIdx, U:U, tex:tex };
  })();

  /* ---------- حالة ---------- */
  var estado = {
    i: 0, talla: 'M', rot: 0, rotV: 0, rotObj: 0, tilt: 0, tiltV: 0,
    arrastrando: false, lastX: 0, lastY: 0, alpha: 1, targetAlpha: 1, mover: false, calma: 0,
    cloth: null, texF: null, texB: null, listo: false, saco: [], ultimo: 0, wind: 1
  };
  var uvArr = null, nrmArr = null, idxArr = null;

  function prepararMalla(cl) {
    var nx = cl.NX, ny = cl.NY, i, j, k;
    uvArr = new Float32Array(nx * ny * 2);
    nrmArr = new Float32Array(nx * ny * 3);
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      k = (j * nx + i) * 2;
      uvArr[k] = i / (nx - 1);
      uvArr[k + 1] = j / (ny - 1);
    }
    idxArr = new Uint16Array((nx - 1) * (ny - 1) * 6);
    var q = 0;
    for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      var a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      idxArr[q++] = a; idxArr[q++] = c; idxArr[q++] = b;
      idxArr[q++] = b; idxArr[q++] = c; idxArr[q++] = d;
    }
  }

  function cargar(i, cb) {
    var p = PRODUCTOS[i], pend = 2, res = {};
    ['front', 'back'].forEach(function (k) {
      var im = new Image();
      im.onload = function () { res[k] = im; if (!--pend) cb(res.front, res.back); };
      im.onerror = function () { if (!--pend) cb(null, null); };
      im.src = p[k];
    });
  }

  function ponerProducto(i, primera) {
    var p = PRODUCTOS[i];
    cargar(i, function (f, b) {
      if (!f) return;
      estado.i = i;
      if (!estado.cloth) {
        estado.cloth = new Cloth(p.aspect, layout.isMobile);
        estado.cloth.setSize(layout.clothH);
        prepararMalla(estado.cloth);
      } else {
        estado.cloth.aspect = p.aspect;
        estado.cloth.setSize(layout.clothH);
        prepararMalla(estado.cloth);
      }
      if (GL) {
        estado.texF = GL.tex(f); estado.texB = GL.tex(b);
      }
      estado.listo = true;
      estado.cloth.impulse(primera ? 0 : 1.6, primera ? 0 : -0.4, layout.clothH * (primera ? 0.02 : 0.05));
      estado.rot = primera ? 0 : (estado.rot > 0 ? 0.5 : -0.5);
      estado.rotV = primera ? 0 : (estado.rot > 0 ? 1.4 : -1.4);
      pintarFicha(i);
    });
  }

  function pintarFicha(i) {
    var p = PRODUCTOS[i];
    $('#pIdx').textContent = p.idx; $('#pCat').textContent = p.cat;
    $('#pName').textContent = p.name; $('#pPrice').textContent = p.price;
    $('#pPrice2').textContent = p.price + ' ' + p.cur;
    $('#pDesc').textContent = p.desc;
    $('#sFab').textContent = p.fab; $('#sFit').textContent = p.fit; $('#sCare').textContent = p.care;
    [].forEach.call(document.querySelectorAll('.cat'), function (b, k) { b.classList.toggle('on', k === i); });
    var ficha = $('#ficha');
    ficha.style.transition = 'none'; ficha.style.opacity = '.0';
    ficha.style.transform = 'translateY(-46%) translateX(-8px)';
    requestAnimationFrame(function () {
      ficha.style.transition = 'opacity .6s ease, transform .7s cubic-bezier(.16,1,.3,1)';
      ficha.style.opacity = '1'; ficha.style.transform = 'translateY(-46%)';
    });
  }

  /* ---------- إطار الرسم ---------- */
  var alambre = null;
  function crearAlambre() {
    var ns = 'http://www.w3.org/2000/svg';
    alambre = document.createElementNS(ns, 'svg');
    alambre.setAttribute('class', 'alambre');
    alambre.setAttribute('aria-hidden', 'true');
    var l = document.createElementNS(ns, 'line');
    l.setAttribute('stroke', 'rgba(234,208,154,.72)');
    l.setAttribute('stroke-width', '1');
    var h = document.createElementNS(ns, 'circle');
    h.setAttribute('r', '2.6'); h.setAttribute('fill', 'none');
    h.setAttribute('stroke', 'rgba(234,208,154,.85)');
    h.setAttribute('stroke-width', '1');
    alambre.appendChild(l); alambre.appendChild(h);
    alambre._l = l; alambre._h = h;
    document.body.appendChild(alambre);
  }

  function normales(cl) {
    var nx = cl.NX, ny = cl.NY, p = cl.pos, o = nrmArr, i, j, ax, ay, az, bx, by, bz, x, y, z, len;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      var a = j * nx + i;
      var i0 = i > 0 ? a - 1 : a, i1 = i < nx - 1 ? a + 1 : a;
      var j0 = j > 0 ? a - nx : a, j1 = j < ny - 1 ? a + nx : a;
      ax = p[i1*3] - p[i0*3]; ay = p[i1*3+1] - p[i0*3+1]; az = p[i1*3+2] - p[i0*3+2];
      bx = p[j1*3] - p[j0*3]; by = p[j1*3+1] - p[j0*3+1]; bz = p[j1*3+2] - p[j0*3+2];
      x = ay*bz - az*by; y = az*bx - ax*bz; z = ax*by - ay*bx;
      len = Math.sqrt(x*x + y*y + z*z) || 1;
      o[a*3] = x/len; o[a*3+1] = y/len; o[a*3+2] = z/len;
    }
  }

  function dibujar() {
    if (!GL || !estado.listo || !estado.cloth) return;
    var gl = GL.gl, cl = estado.cloth, nx = cl.NX, ny = cl.NY;
    normales(cl);
    gl.viewport(0, 0, GL.cv.width, GL.cv.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, GL.bPos);
    gl.bufferData(gl.ARRAY_BUFFER, cl.pos, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, GL.bUV);
    gl.bufferData(gl.ARRAY_BUFFER, uvArr, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, GL.bNrm);
    gl.bufferData(gl.ARRAY_BUFFER, nrmArr, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, GL.bIdx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idxArr, gl.STATIC_DRAW);
    var c = Math.cos(estado.rot), s = Math.sin(estado.rot);
    var ct = Math.cos(estado.tilt), st = Math.sin(estado.tilt);
    /* Rx * Ry في ترتيب العمود */
    var m = new Float32Array([
      c, 0, -s,
      st * s, ct, st * c,
      ct * s, -st, ct * c
    ]);
    gl.uniformMatrix3fv(GL.U.rot, false, m);
    var pin = cl.pinIdx * 3;
    gl.uniform2f(GL.U.pivot, cl.pos[pin], cl.pos[pin+1]);
    gl.uniform2f(GL.U.res, innerWidth, innerHeight);
    gl.uniform1f(GL.U.alpha, estado.alpha);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, estado.texF);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, estado.texB);
    gl.drawElements(gl.TRIANGLES, idxArr.length, gl.UNSIGNED_SHORT, 0);
    /* السلك */
    if (alambre) {
      var px = cl.pos[pin], py = cl.pos[pin+1];
      var top = layout.railTop;
      alambre._l.setAttribute('x1', px); alambre._l.setAttribute('y1', py);
      alambre._l.setAttribute('x2', px); alambre._l.setAttribute('y2', top);
      alambre._h.setAttribute('cx', px); alambre._h.setAttribute('cy', py);
      alambre.style.opacity = estado.alpha;
    }
  }

  function frame(ts) {
    var t = ts * 0.001;
    var dt = Math.min(0.05, estado.ultimo ? t - estado.ultimo : 0.016);
    estado.ultimo = t;
    if (estado.cloth && estado.listo) {
      if (!reduce && estado.mover) estado.cloth.step(t, estado.wind);
      if (!estado.arrastrando) {
        var obj = Math.round(estado.rot / Math.PI) * Math.PI;
        estado.rotV += (obj - estado.rot) * 7.5 * dt;
        estado.rotV *= 0.90;
        estado.rot += estado.rotV * dt;
        estado.tiltV += (0 - estado.tilt) * 6 * dt;
        estado.tiltV *= 0.88;
        estado.tilt += estado.tiltV * dt;
      } else {
        estado.tilt += estado.tiltV * dt;
        estado.tilt = clamp(estado.tilt, -0.3, 0.3);
        estado.tiltV *= 0.8;
      }
      estado.alpha += (estado.targetAlpha - estado.alpha) * Math.min(1, dt * 7);
      dibujar();
    }
    requestAnimationFrame(frame);
  }

  /* ---------- واجهة ---------- */
  function construirTallas() {
    var row = $('#sizeRow');
    row.innerHTML = '';
    TALLAS.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tag' + (t === estado.talla ? ' on' : '');
      b.textContent = t; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', t === estado.talla ? 'true' : 'false');
      b.onclick = function () {
        estado.talla = t;
        [].forEach.call(row.children, function (c) {
          var on = c.textContent === t;
          c.classList.toggle('on', on); c.setAttribute('aria-checked', on ? 'true' : 'false');
        });
      };
      row.appendChild(b);
    });
  }

  var bolsa = [];
  function pintarBolsa() {
    var list = $('#bagList'), total = 0, n = 0;
    list.innerHTML = '';
    if (!bolsa.length) {
      list.innerHTML = '<p class="bp-vacia">الحقيبة فاضية لسه. اختار مقاسك وأضف القطعة.</p>';
    }
    bolsa.forEach(function (it, k) {
      total += it.precio; n += it.qty;
      var d = document.createElement('div');
      d.className = 'bp-item';
      d.innerHTML = '<img alt="" src="' + it.img + '"><div><h3>' + it.nombre + '</h3><p>مقاس ' + it.talla +
        ' · ' + it.qty + ' قطعة</p><p>' + it.precio.toLocaleString('en-US') + ' ج.م</p></div>' +
        '<button class="quita" aria-label="شيل"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
      d.querySelector('.quita').onclick = function () { bolsa.splice(k, 1); pintarBolsa(); };
      list.appendChild(d);
    });
    $('#bagTotal').textContent = total.toLocaleString('en-US') + ' ج.م';
    $('#bagCount').textContent = n;
    $('#bagBtn').setAttribute('aria-label', 'افتح الحقيبة، ' + n + ' قطع');
  }

  function abrirBolsa(on) {
    $('#bagPanel').classList.toggle('on', on);
    $('#bagPanel').setAttribute('aria-hidden', on ? 'false' : 'true');
    $('#velo').hidden = false;
    $('#velo').classList.toggle('on', on);
    setTimeout(function () { if (!on) $('#velo').hidden = true; }, 450);
  }
  function abrirMenu(on) {
    $('#menu').classList.toggle('on', on);
    $('#menu').setAttribute('aria-hidden', on ? 'false' : 'true');
    $('#menuBtn').setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  function abrirGuia(on) { $('#guia').classList.toggle('on', on); $('#guia').setAttribute('aria-hidden', on ? 'false' : 'true'); }

  function conectar() {
    $('#sizeRow').addEventListener('click', function (e) { if (e.target.tagName === 'BUTTON') e.stopPropagation(); });
    $('#addBtn').onclick = function () {
      var p = PRODUCTOS[estado.i];
      var ya = bolsa.filter(function (x) { return x.nombre === p.name && x.talla === estado.talla; })[0];
      if (ya) ya.qty++;
      else bolsa.push({ nombre: p.name, precio: parseInt(p.price.replace(/,/g, ''), 10), talla: estado.talla, qty: 1, img: p.front });
      pintarBolsa();
      var b = $('#addBtn'); b.classList.add('hecho');
      b.querySelector('.ag-txt').textContent = 'اتضافت للحقيبة ✓';
      setTimeout(function () { b.classList.remove('hecho'); b.querySelector('.ag-txt').textContent = 'أضف إلى الحقيبة'; }, 1500);
      var bb = $('#bagBtn'); bb.classList.remove('recibe'); void bb.offsetWidth; bb.classList.add('recibe');
      estado.cloth.impulse(0.4, -0.2, layout.clothH * 0.03);
    };
    $('#bagBtn').onclick = function () { abrirBolsa(true); };
    $('#bagClose').onclick = function () { abrirBolsa(false); };
    $('#velo').onclick = function () { abrirBolsa(false); };
    $('#checkoutBtn').onclick = function () { $('#bpNota').hidden = false; };
    $('#menuBtn').onclick = function () { abrirMenu(true); };
    $('#menuClose').onclick = function () { abrirMenu(false); };
    [].forEach.call(document.querySelectorAll('.menu-links a'), function (a) {
      a.onclick = function () { abrirMenu(false); };
    });
    $('#guiaBtn').onclick = function () { abrirGuia(true); };
    $('#guiaClose').onclick = function () { abrirGuia(false); };
    $('#guia').onclick = function (e) { if (e.target.id === 'guia') abrirGuia(false); };
    [].forEach.call(document.querySelectorAll('.cat'), function (b) {
      b.onclick = function () {
        var i = +b.dataset.i;
        if (i === estado.i) return;
        estado.targetAlpha = 0;
        setTimeout(function () { ponerProducto(i, false); estado.targetAlpha = 1; }, 190);
      };
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { abrirBolsa(false); abrirMenu(false); abrirGuia(false); }
      if (e.key === 'ArrowRight') { estado.rotV += 0.9; }
      if (e.key === 'ArrowLeft') { estado.rotV -= 0.9; }
      if (e.key === 'ArrowDown') { var n = (estado.i + 1) % PRODUCTOS.length; estado.targetAlpha = 0; setTimeout(function () { ponerProducto(n, false); estado.targetAlpha = 1; }, 190); }
      if (e.key === 'ArrowUp') { var m = (estado.i + PRODUCTOS.length - 1) % PRODUCTOS.length; estado.targetAlpha = 0; setTimeout(function () { ponerProducto(m, false); estado.targetAlpha = 1; }, 190); }
    });
  }

  function arrastre() {
    var cv = $('#stage'), movido = 0;
    cv.addEventListener('pointerdown', function (e) {
      estado.arrastrando = true; estado.lastX = e.clientX; estado.lastY = e.clientY; movido = 0;
      estado.mover = true; clearTimeout(estado.calma);
      cv.classList.add('arrastra');
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    });
    cv.addEventListener('pointermove', function (e) {
      if (!estado.arrastrando) return;
      var dx = e.clientX - estado.lastX, dy = e.clientY - estado.lastY;
      estado.lastX = e.clientX; estado.lastY = e.clientY;
      movido += Math.abs(dx) + Math.abs(dy);
      estado.rot += dx * 0.0105;
      estado.rotV = clamp(dx * 0.075, -3.4, 3.4);
      estado.tiltV = clamp(estado.tiltV + dy * 0.0011, -1.2, 1.2);
      if (estado.cloth) estado.cloth.impulse(-dx * 0.30, dy * 0.10, 1);
    });
    function soltar() {
      if (!estado.arrastrando) return;
      estado.arrastrando = false; cv.classList.remove('arrastra');
      if (movido < 8 && estado.cloth) estado.cloth.impulse(0.8, -0.2, layout.clothH * 0.02);
      clearTimeout(estado.calma);
      estado.calma = setTimeout(function () {
        estado.mover = false;
        if (estado.cloth) { estado.cloth.setSize(layout.clothH); prepararMalla(estado.cloth); }
      }, 900);
    }
    cv.addEventListener('pointerup', soltar);
    cv.addEventListener('pointercancel', soltar);
    cv.addEventListener('pointerleave', function () { if (estado.arrastrando) soltar(); });
  }

  function escalarLienzo() {
    if (!GL) return;
    var dpr = Math.min(2, devicePixelRatio || 1);
    GL.cv.width = Math.round(innerWidth * dpr);
    GL.cv.height = Math.round(innerHeight * dpr);
  }

  var tmr = null;
  function alRedimensionar() {
    clearTimeout(tmr);
    tmr = setTimeout(function () {
      medir(); escalarLienzo();
      if (estado.cloth) {
        estado.cloth.aspect = PRODUCTOS[estado.i].aspect;
        estado.cloth.setSize(layout.clothH);
        prepararMalla(estado.cloth);
      }
    }, 140);
  }

  function init() {
    medir(); escalarLienzo(); crearAlambre();
    construirTallas(); pintarBolsa(); conectar(); arrastre();
    addEventListener('resize', alRedimensionar);
    addEventListener('load', ajustarPista);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ajustarPista(); });
    addEventListener('orientationchange', alRedimensionar);
    estado.alpha = 0; estado.targetAlpha = 1;
    ponerProducto(0, true);
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
