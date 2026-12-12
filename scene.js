(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!window.THREE) { console.warn("scene.js: Three.js did not load"); return; }
  var cvs = document.getElementById("gl");
  if (!cvs) {
    cvs = document.createElement("canvas"); cvs.id = "gl"; cvs.setAttribute("aria-hidden", "true");
    document.body.insertBefore(cvs, document.body.firstChild);
  }
  // inline styles so the 3D works even if the CSS file is missing or overwritten
  cvs.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100%;z-index:0;pointer-events:none";
  var p = 0, sp = 0, mx = 0, my = 0;
  function color() { return getComputedStyle(document.body).color; }

  try {
    var r = new THREE.WebGLRenderer({ canvas: cvs, alpha: true, antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    var sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 100);
    cam.position.z = 7;

    var mat = new THREE.LineBasicMaterial({ transparent: true, opacity: .3, color: color() });
    var gm  = new THREE.LineBasicMaterial({ transparent: true, opacity: .14, color: color() });
    var pm  = new THREE.PointsMaterial({ size: .07, transparent: true, opacity: .85, color: color() });

    var net = new THREE.Group(); sc.add(net);
    var N = 64, P = [], lp = [], i, j;
    for (i = 0; i < N; i++) P.push(new THREE.Vector3((Math.random()-.5)*6, (Math.random()-.5)*5, (Math.random()-.5)*5));
    for (i = 0; i < N; i++) for (j = i+1; j < N; j++)
      if (P[i].distanceTo(P[j]) < 1.7) lp.push(P[i].x,P[i].y,P[i].z, P[j].x,P[j].y,P[j].z);
    var lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
    net.add(new THREE.LineSegments(lg, mat));
    net.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(P), pm));

    var gp = [];
    for (i = -10; i <= 10; i++) gp.push(i,0,-10, i,0,10, -10,0,i, 10,0,i);
    var gg = new THREE.BufferGeometry();
    gg.setAttribute("position", new THREE.Float32BufferAttribute(gp, 3));
    var fl = new THREE.LineSegments(gg, gm); fl.position.y = -3; sc.add(fl);

    function size() {
      r.setSize(innerWidth, innerHeight, false);
      cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    }
    size(); addEventListener("resize", size);
    addEventListener("pointermove", function (e) { mx = e.clientX/innerWidth - .5; my = e.clientY/innerHeight - .5; });
    addEventListener("scroll", function () {
      var max = document.documentElement.scrollHeight - innerHeight;
      p = max > 0 ? scrollY / max : 0;
    }, { passive: true });

    // Call window.sceneRecolor() after switching Light/Dark manually
    window.sceneRecolor = function () {
      setTimeout(function () { var c = color(); mat.color.set(c); gm.color.set(c); pm.color.set(c); }, 50);
    };
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", window.sceneRecolor);

    (function loop(t) {
      requestAnimationFrame(loop);
      sp += (p - sp) * .05;
      var wide = innerWidth > 760 ? 1 : .3;
      net.rotation.y = sp*3 + mx*.3 + (reduce ? 0 : t*.00008);
      net.rotation.x = sp*.6 + my*.2;
      net.position.x = (1.8 - sp*3.6) * wide;
      net.position.y = Math.sin(sp*Math.PI) * .4;
      fl.position.z = reduce ? 0 : (sp*28) % 1;
      r.render(sc, cam);
    })(0);
  } catch (e) { cvs.style.display = "none"; }
})();