/* ظِلّ — صفحة قطعة واحدة، القطعة معلّقة في الغرفة وبتتحرك زي القماش */
(function () {
  'use strict';
  var Z = window.ZIMG || {};

  var TALLAS = ['XS','S','M','L','XL'];
  var TALLAS_JEANS = ['28','30','32','34','36'];
  var SLUG = ['jacket','jeans','tee'];

  var PRODUCTOS = [
    { idx:'01', cat:'خارجي', name:'جاكيت بسحّاب', price:'3,200', cur:'ج.م',
      desc:'كانفاس أسود مغسول، رقبة واقفة، جيوب صدر بسحّاب، والنجمة الكروم على الضهر.',
      fab:'كانفاس قطن ١٠٠٪، ١٢ أونصة', fit:'واسعة، بتقع على الوسط', care:'غسيل بارد مقلوب، تنشيف بالتعليق',
      front:Z.jacketF, back:Z.jacketB, aspect:1100/892, sizes:TALLAS },
    { idx:'02', cat:'دنيم', name:'جينز مستقيم', price:'1,850', cur:'ج.م',
      desc:'دنيم أسود مغسول، قَصّة مستقيمة من الوسط لحد الكعب، والنجمة الكروم على الفخذ.',
      fab:'دنيم قطن ١٠٠٪، ١٣.٥ أونصة', fit:'مستقيم، عالي عند الوسط', care:'غسيل مقلوب، بارد، تنشيف بالتعليق',
      front:Z.jeansF, back:Z.jeansB, aspect:758/1400, sizes:TALLAS_JEANS },
    { idx:'03', cat:'تيشيرتات', name:'تيشيرت نجمة', price:'650', cur:'ج.م',
      desc:'قطن مغسول تقيل، قَصّة واسعة، نجمة كروم صغيرة على الصدر، ونجمة كبيرة على الضهر.',
      fab:'قطن ١٠٠٪، ٢٦٠ جرام', fit:'واسعة، كتف مسدول', care:'غسيل بارد مقلوب، تنشيف بالتعليق',
      front:Z.teeF, back:Z.teeB, aspect:1100/921, sizes:TALLAS }
  ];

  /* إطار الصورة: نسبة إحداثيات الإطار الذهبي في الصورة نفسها */
  var FOTO = {
    d: { src:Z.bgd, w:2400, h:1340, x0:0.3396, x1:0.6628, yt:0.2572, yb:0.8740 },
    m: { src:Z.bgm, w:670,  h:1200, x0:0.1904, x1:0.7992, yt:0.3452, yb:0.7812 }
  };

  /* توقيتات اللفة، مأخوذة من كود الموقع الأصلي: حساسية .0085 راديان/بكسل،
     سرعة قصوى 9 راديان/ثانية، نابض حرج 576/48 أثناء السحب، وتباطؤ 7 راديان/ث² بعد السحب */
  var ROT_SENS = 0.0085, ROT_VMAX = 9, ROT_K = 576, ROT_C = 48, ROT_FRENO = 7;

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
    var n = this.n;
    if (!this.base || this.base.length !== n * 3) this.base = new Float32Array(n * 3);
    for (k = 0; k < n * 3; k++) this.base[k] = this.pos[k];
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
    var vs = 'attribute vec3 aPos;attribute vec2 aUV;attribute vec3 aNrm;uniform mat3 uRot;uniform vec2 uPivot;uniform vec2 uRes;uniform float uPersp;uniform float uTime;uniform float uSway;uniform float uAlto;varying vec2 vUV;varying vec3 vN;void main(){vec3 p=aPos-vec3(uPivot,0.0);float w=clamp(p.y/max(uAlto,1.0),0.0,1.0);p.x+=sin(uTime*0.9+w*2.4)*uSway*w;p.z+=cos(uTime*0.7+w*1.7)*uSway*0.55*w;vec3 r=uRot*p;float k=uPersp/max(uPersp+r.z,240.0);vec2 sp=uPivot+r.xy*k;gl_Position=vec4(sp.x/uRes.x*2.0-1.0,1.0-sp.y/uRes.y*2.0,clamp(-r.z*0.002,-0.9,0.9),1.0);vN=uRot*aNrm;vUV=aUV;}';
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
      alpha: gl.getUniformLocation(pr, 'uAlpha'),
      time: gl.getUniformLocation(pr, 'uTime'),
      sway: gl.getUniformLocation(pr, 'uSway'),
      alto: gl.getUniformLocation(pr, 'uAlto')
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
    i: 0, talla: null, rot: 0, rotV: 0, rotZ: 0, settle: null, samples: [], relajando: 0, sucio: true, tiempo: 0, rot0: 0, tilt: 0, tiltV: 0,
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
      estado.listo = true; estado.sucio = true; estado.relajando = 0;
      estado.cloth.impulse(primera ? 0 : 1.6, primera ? 0 : -0.4, layout.clothH * (primera ? 0.02 : 0.05));
      estado.rot = primera ? 0 : (estado.rot > 0 ? 0.35 : -0.35);
      estado.rotV = 0;
      estado.settle = primera ? null : { tipo: 'tween', t: 0, dur: 0.5, from: estado.rot,
        to: Math.round(estado.rot / Math.PI) * Math.PI + (estado.rot > 0 ? Math.PI : -Math.PI) };
      construirTallas();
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

  function relajar(dt) {
    var cl = estado.cloth;
    if (!cl || !cl.base) return;
    var p = cl.pos, b = cl.base, n = cl.n * 3, k = Math.min(1, dt * 6.5), i;
    for (i = 0; i < n; i++) p[i] += (b[i] - p[i]) * k;
    cl.old.set(p);
    if (estado.relajando <= 0) { p.set(b); cl.old.set(b); }
  }

  function dibujar() {
    if (!GL || !estado.listo || !estado.cloth) return;
    var gl = GL.gl, cl = estado.cloth, nx = cl.NX, ny = cl.NY;
    if (estado.sucio) { normales(cl); estado.sucio = false; }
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
    gl.uniform1f(GL.U.time, estado.tiempo);
    gl.uniform1f(GL.U.sway, layout.clothH * (layout.isMobile ? 0.009 : 0.012));
    gl.uniform1f(GL.U.alto, layout.clothH);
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
      estado.tiempo = t;
      if (!reduce) {
        if (estado.arrastrando) { estado.cloth.step(t, estado.wind); estado.sucio = true; }
        else if (estado.relajando > 0) { estado.relajando -= dt; relajar(dt); estado.sucio = true; }
      }
      if (!estado.arrastrando) {
        var S = estado.settle;
        if (S) {
          S.t += dt;
          if (S.tipo === 'tween') {
            var pp = Math.min(S.t / S.dur, 1), ee = 1 - Math.pow(1 - pp, 3);
            estado.rot = S.from + (S.to - S.from) * ee;
            estado.rotV = 0;
            if (pp >= 1) estado.settle = null;
          } else {
            var wS = Math.abs(S.v) / S.a;
            if (S.t >= wS) { estado.rot = S.target; estado.rotV = 0; estado.settle = null; }
            else {
              estado.rot = S.from + S.v * S.t - 0.5 * S.dir * S.a * S.t * S.t;
              estado.rotV = S.v - S.dir * S.a * S.t;
            }
          }
        } else {
          estado.rotV = 0;
        }
        estado.tiltV += (0 - estado.tilt) * 6 * dt;
        estado.tiltV *= 0.88;
        estado.tilt += estado.tiltV * dt;
      } else {
        /* متابعة الصباع: نابض حرج الزنبرك، اللفة تلحق الحركة من أول بكسل */
        estado.rotV = clamp(estado.rotV + (ROT_K * (estado.rotZ - estado.rot) - ROT_C * estado.rotV) * dt, -ROT_VMAX, ROT_VMAX);
        estado.rot += estado.rotV * dt;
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
  function tallasDe(i) { return (PRODUCTOS[i] && PRODUCTOS[i].sizes) || TALLAS; }
  function marcarAviso(on) {
    var a = $('#sizeAviso');
    if (a) a.hidden = !on;
    var row = $('#sizeRow');
    if (!row) return;
    row.classList.remove('falta');
    if (on) { void row.offsetWidth; row.classList.add('falta'); }
  }
  function construirTallas() {
    var row = $('#sizeRow'), lista = tallasDe(estado.i);
    if (estado.talla && lista.indexOf(estado.talla) < 0) estado.talla = null;
    row.innerHTML = '';
    lista.forEach(function (t) {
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
        marcarAviso(false);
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
    if (!on) abrirCheckout(false);
    velo(on || $('#menu').classList.contains('on'));
  }
  function abrirMenu(on) {
    $('#menu').classList.toggle('on', on);
    $('#menu').setAttribute('aria-hidden', on ? 'false' : 'true');
    $('#menuBtn').setAttribute('aria-expanded', on ? 'true' : 'false');
    velo(on || $('#bagPanel').classList.contains('on'));
  }
  function velo(on) {
    var v = $('#velo');
    v.hidden = false;
    v.classList.toggle('on', !!on);
    setTimeout(function () { if (!on && !$('#bagPanel').classList.contains('on') && !$('#menu').classList.contains('on')) v.hidden = true; }, 450);
  }
  function pintarMenu() {
    var box = $('#menuPiezas');
    if (!box) return;
    box.innerHTML = '';
    PRODUCTOS.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pieza';
      b.innerHTML = '<img alt="" src="' + p.front + '">' +
        '<span><span class="pieza-cat">' + p.idx + ' · ' + p.cat + '</span>' +
        '<span class="pieza-nom">' + p.name + '</span></span>' +
        '<span class="pieza-pr">' + p.price + ' ' + p.cur + '</span>';
      b.onclick = function () { abrirMenu(false); irA(i); };
      box.appendChild(b);
    });
  }
  function abrirGuia(on) { $('#guia').classList.toggle('on', on); $('#guia').setAttribute('aria-hidden', on ? 'false' : 'true'); }

  function slugDe(i) { return SLUG[i] || SLUG[0]; }
  function leerUrl() {
    var m = /[?&]piece=([a-z]+)/.exec(location.search);
    if (!m) return 0;
    var k = SLUG.indexOf(m[1]);
    return k < 0 ? 0 : k;
  }
  function ponerUrl(i, push) {
    var u = location.pathname + '?piece=' + slugDe(i);
    try { if (push) history.pushState({ i: i }, '', u); else history.replaceState({ i: i }, '', u); } catch (e) {}
  }
  function girar(to, dur) {
    estado.settle = { tipo: 'tween', t: 0, dur: dur || 0.42, from: estado.rot, to: to };
    estado.rotV = 0;
  }
  function irA(i) {
    if (i === estado.i) return;
    estado.targetAlpha = 0;
    setTimeout(function () { ponerProducto(i, false); estado.targetAlpha = 1; }, 190);
    ponerUrl(i, true);
  }

  function costeEnvio() {
    var r = document.querySelector('input[name="envio"]:checked');
    return r && r.value === 'express' ? 120 : 0;
  }
  function totalBolsa() {
    var t = 0;
    bolsa.forEach(function (it) { t += it.precio * it.qty; });
    return t;
  }
  function pintarTotales() {
    var el = $('#coTotal');
    if (el) el.textContent = (totalBolsa() + costeEnvio()).toLocaleString('en-US') + ' ج.م';
  }
  function abrirCheckout(on) {
    $('#bagPanel').classList.toggle('co-on', on);
    $('#bagTitle').textContent = on ? 'الطلب' : 'حقيبتك';
    if (on) { $('#coHecho').hidden = true; $('#coForm').hidden = false; pintarTotales(); }
  }

  function conectar() {
    $('#sizeRow').addEventListener('click', function (e) { if (e.target.tagName === 'BUTTON') e.stopPropagation(); });
    $('#addBtn').onclick = function () {
      if (!estado.talla) { marcarAviso(true); return; }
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
    $('#velo').onclick = function () { abrirBolsa(false); abrirMenu(false); };
    $('#checkoutBtn').onclick = function () { abrirCheckout(true); };
    $('#coBack').onclick = function () { abrirCheckout(false); };
    [].forEach.call(document.querySelectorAll('input[name="envio"]'), function (r) {
      r.onchange = function () {
        [].forEach.call(document.querySelectorAll('.co-ship label'), function (l) { l.classList.remove('on'); });
        var lab = r.closest('label'); if (lab) lab.classList.add('on');
        pintarTotales();
      };
    });
    var primera = document.querySelector('.co-ship label'); if (primera) primera.classList.add('on');
    $('#coForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var campos = this.querySelectorAll('input[required], select[required]'), falta = false;
      [].forEach.call(campos, function (f) {
        if (!f.value.trim()) { falta = true; f.classList.add('falta'); } else f.classList.remove('falta');
      });
      if (falta) { $('#coErr').hidden = false; return; }
      $('#coErr').hidden = true;
      this.hidden = true;
      $('#coHecho').hidden = false;
    });
    $('#coReset').onclick = function () {
      $('#coForm').reset();
      [].forEach.call(document.querySelectorAll('.co-ship label'), function (l) { l.classList.remove('on'); });
      var p2 = document.querySelector('.co-ship label'); if (p2) p2.classList.add('on');
      abrirCheckout(false);
      bolsa = []; pintarBolsa();
    };
    $('#menuBtn').onclick = function () { abrirMenu(true); };
    $('#menuClose').onclick = function () { abrirMenu(false); };
    [].forEach.call(document.querySelectorAll('#menu a[href^="#"]'), function (a) {
      a.onclick = function () { abrirMenu(false); };
    });
    $('#menuGuia').onclick = function () { abrirMenu(false); abrirGuia(true); };
    $('#pieGuia').onclick = function (e) { e.preventDefault(); abrirGuia(true); };
    $('#guiaBtn').onclick = function () { abrirGuia(true); };
    $('#guiaClose').onclick = function () { abrirGuia(false); };
    $('#guia').onclick = function (e) { if (e.target.id === 'guia') abrirGuia(false); };
    [].forEach.call(document.querySelectorAll('.cat'), function (b) {
      b.onclick = function () { irA(+b.dataset.i); };
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { abrirBolsa(false); abrirMenu(false); abrirGuia(false); }
      if (e.key === 'ArrowRight') { girar(estado.rot + Math.PI); }
      if (e.key === 'ArrowLeft') { girar(estado.rot - Math.PI); }
      if (e.key === 'ArrowDown') { irA((estado.i + 1) % PRODUCTOS.length); }
      if (e.key === 'ArrowUp') { irA((estado.i + PRODUCTOS.length - 1) % PRODUCTOS.length); }
    });
  }

  function arrastre() {
    var cv = $('#stage'), movido = 0;
    cv.addEventListener('pointerdown', function (e) {
      estado.arrastrando = true; estado.lastX = e.clientX; estado.lastY = e.clientY; movido = 0;
      estado.rot0 = estado.rot; estado.rotZ = estado.rot; estado.rotV = 0; estado.settle = null;
      estado.samples = [[performance.now(), estado.rotZ]];
      var pi = $('#pista'); if (pi) pi.style.opacity = 0;
      estado.mover = true; clearTimeout(estado.calma);
      cv.classList.add('arrastra');
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    });
    cv.addEventListener('pointermove', function (e) {
      if (!estado.arrastrando) return;
      var dx = e.clientX - estado.lastX, dy = e.clientY - estado.lastY;
      estado.lastX = e.clientX; estado.lastY = e.clientY;
      movido += Math.abs(dx) + Math.abs(dy);
      estado.rotZ += dx * ROT_SENS;
      var ahora = performance.now();
      estado.samples.push([ahora, estado.rotZ]);
      while (estado.samples.length > 2 && ahora - estado.samples[0][0] > 100) estado.samples.shift();
      estado.tiltV = clamp(estado.tiltV + dy * 0.0011, -1.2, 1.2);
      if (estado.cloth) estado.cloth.impulse(-dx * 0.30, dy * 0.10, 1);
    });
    function soltar() {
      if (!estado.arrastrando) return;
      estado.arrastrando = false; cv.classList.remove('arrastra');
      /* بعد السحب: لو الحركة خفيفة القطعة تقف مكانها، ولو فيه رمية بتكمل
         بتباطؤ ثابت لحد أقرب نص لفة في اتجاه الرمية (نفس حساب المصدر) */
      var ahora = performance.now(), sa = estado.samples, vel = 0;
      if (sa.length >= 2 && ahora - sa[sa.length - 1][0] <= 60) {
        var a0 = sa[0], a1 = sa[sa.length - 1];
        if (a1[0] > a0[0]) vel = (a1[1] - a0[1]) / ((a1[0] - a0[0]) / 1000);
      }
      if (movido < 8) {
        estado.settle = null; estado.rotV = 0;
      } else if (Math.abs(vel) < 0.3 && Math.abs(estado.rotV) < 1.5) {
        /* سحب هادي: تثبيت سريع على أقرب نص لفة، ومش رجوع للوش لو السحب عدّى الحد */
        var dirR = estado.rot >= 0 ? 1 : -1;
        var Mc = Math.round(estado.rot / Math.PI) * Math.PI;
        if (Math.abs(Mc) < 1e-6) Mc = dirR * Math.PI;
        girar(Mc, 0.24);
      } else {
        var v = clamp(vel, -ROT_VMAX, ROT_VMAX), dir = v < 0 ? -1 : 1;
        var dist = v * v / (2 * ROT_FRENO);
        var M = Math.round((estado.rot + dist * dir) / Math.PI) * Math.PI;
        if ((M - estado.rot) * dir < 0.05) M += dir * Math.PI;
        var kk = Math.abs(M - estado.rot);
        var ac = v * v / (2 * kk);
        if (ac < 0.8 || ac > 20) ac = ROT_FRENO;
        estado.settle = { tipo: 'frenada', t: 0, v: v, dir: dir, from: estado.rot, a: ac, target: M };
        estado.rotV = v;
      }
      estado.relajando = 0.55;
      if (movido < 8 && estado.cloth) estado.cloth.impulse(0.8, -0.2, layout.clothH * 0.02);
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
        estado.sucio = true; estado.relajando = 0;
      }
    }, 140);
  }

  function init() {
    medir(); escalarLienzo(); crearAlambre();
    construirTallas(); pintarBolsa(); pintarMenu(); conectar(); arrastre();
    addEventListener('resize', alRedimensionar);
    addEventListener('load', ajustarPista);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ajustarPista(); });
    addEventListener('orientationchange', alRedimensionar);
    estado.alpha = 0; estado.targetAlpha = 1;
    var ini = leerUrl();
    ponerProducto(ini, true);
    ponerUrl(ini, false);
    addEventListener('popstate', function () {
      var k = leerUrl();
      if (k === estado.i) return;
      estado.targetAlpha = 0;
      setTimeout(function () { ponerProducto(k, false); estado.targetAlpha = 1; }, 190);
    });
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
