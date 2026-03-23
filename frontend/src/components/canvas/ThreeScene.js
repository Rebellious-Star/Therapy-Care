import { useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';

// ===================== ATOM INTRO SCENE =====================
export function AtomIntroScene({ className = '', onAtomClick, phase = 'idle' }) {
  const containerRef = useRef(null);
  const sceneRef = useRef({});

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const w = container.clientWidth, h = container.clientHeight;

    // Scene setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a1a1a, 0.04);
    const camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 200);
    camera.position.set(0, 0, 12);
    const renderer = new THREE.WebGLRenderer({ alpha: false, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x0a1a1a);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x334455, 0.4);
    scene.add(ambientLight);
    const pointLight = new THREE.PointLight(0x4AAAAA, 3, 20);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);
    const hemisphereLight = new THREE.HemisphereLight(0x2A4F4F, 0x0a1a1a, 0.3);
    scene.add(hemisphereLight);

    // === STARFIELD ===
    const starCount = 4000;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 120;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 120;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 120;
      starSizes[i] = Math.random() * 0.08 + 0.02;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.7, sizeAttenuation: true });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // === NEBULA PARTICLES ===
    const nebulaCount = 800;
    const nebulaGeo = new THREE.BufferGeometry();
    const nebulaPos = new Float32Array(nebulaCount * 3);
    const nebulaCols = new Float32Array(nebulaCount * 3);
    const palette = [new THREE.Color(0x2A4F4F), new THREE.Color(0x8DA399), new THREE.Color(0xE6B8A2), new THREE.Color(0x1a3a3a)];
    for (let i = 0; i < nebulaCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 6 + Math.random() * 15;
      nebulaPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      nebulaPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      nebulaPos[i * 3 + 2] = r * Math.cos(phi);
      const c = palette[Math.floor(Math.random() * palette.length)];
      nebulaCols[i * 3] = c.r; nebulaCols[i * 3 + 1] = c.g; nebulaCols[i * 3 + 2] = c.b;
    }
    nebulaGeo.setAttribute('position', new THREE.BufferAttribute(nebulaPos, 3));
    nebulaGeo.setAttribute('color', new THREE.BufferAttribute(nebulaCols, 3));
    const nebulaMat = new THREE.PointsMaterial({ size: 0.15, vertexColors: true, transparent: true, opacity: 0.3, sizeAttenuation: true, blending: THREE.AdditiveBlending });
    const nebula = new THREE.Points(nebulaGeo, nebulaMat);
    scene.add(nebula);

    // === ATOM GROUP ===
    const atomGroup = new THREE.Group();
    atomGroup.position.set(0, 0, -8);
    atomGroup.scale.setScalar(0.01);
    scene.add(atomGroup);

    // Nucleus - inner core
    const nucleusCoreGeo = new THREE.IcosahedronGeometry(0.45, 2);
    const nucleusCoreMat = new THREE.MeshPhongMaterial({ color: 0x2A4F4F, emissive: 0x2A4F4F, emissiveIntensity: 0.6, transparent: true, opacity: 0.9, shininess: 100 });
    const nucleusCore = new THREE.Mesh(nucleusCoreGeo, nucleusCoreMat);
    atomGroup.add(nucleusCore);

    // Nucleus - wireframe overlay
    const nucleusWireGeo = new THREE.IcosahedronGeometry(0.55, 1);
    const nucleusWireMat = new THREE.MeshBasicMaterial({ color: 0x8DA399, wireframe: true, transparent: true, opacity: 0.4 });
    const nucleusWire = new THREE.Mesh(nucleusWireGeo, nucleusWireMat);
    atomGroup.add(nucleusWire);

    // Nucleus - outer glow
    const glowGeo = new THREE.SphereGeometry(0.8, 32, 32);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x4AAAAA, transparent: true, opacity: 0.08, side: THREE.BackSide });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    atomGroup.add(glow);

    // === ORBITAL RINGS ===
    const ringConfigs = [
      { radius: 2.0, rotation: [0, 0, 0] },
      { radius: 2.2, rotation: [Math.PI / 3, Math.PI / 6, 0] },
      { radius: 1.8, rotation: [-Math.PI / 4, 0, Math.PI / 3] },
    ];
    const rings = ringConfigs.map(cfg => {
      const ringGeo = new THREE.TorusGeometry(cfg.radius, 0.012, 8, 128);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x8DA399, transparent: true, opacity: 0.25 });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.set(...cfg.rotation);
      atomGroup.add(ring);
      return ring;
    });

    // === ELECTRONS ===
    const electronColors = [0xE6B8A2, 0x8DA399, 0xFFFFFF];
    const electrons = ringConfigs.map((cfg, i) => {
      const eGeo = new THREE.SphereGeometry(0.08, 16, 16);
      const eMat = new THREE.MeshBasicMaterial({ color: electronColors[i] });
      const electron = new THREE.Mesh(eGeo, eMat);
      // Electron glow
      const eGlowGeo = new THREE.SphereGeometry(0.15, 16, 16);
      const eGlowMat = new THREE.MeshBasicMaterial({ color: electronColors[i], transparent: true, opacity: 0.2 });
      const eGlow = new THREE.Mesh(eGlowGeo, eGlowMat);
      electron.add(eGlow);
      atomGroup.add(electron);
      return { mesh: electron, cfg, speed: 1.0 + i * 0.3 };
    });

    // === BURST PARTICLES (initially hidden) ===
    const burstCount = 200;
    const burstGeo = new THREE.BufferGeometry();
    const burstPos = new Float32Array(burstCount * 3);
    const burstVel = new Float32Array(burstCount * 3);
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
    const burstMat = new THREE.PointsMaterial({ color: 0x8DA399, size: 0.08, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    scene.add(burstPoints);
    for (let i = 0; i < burstCount; i++) {
      burstVel[i * 3] = (Math.random() - 0.5) * 0.3;
      burstVel[i * 3 + 1] = (Math.random() - 0.5) * 0.3;
      burstVel[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }

    // Store refs for phase transitions
    sceneRef.current = { scene, camera, renderer, atomGroup, nucleusCore, nucleusWire, glow, rings, electrons, stars, nebula, burstPoints, burstGeo, burstVel, burstMat, pointLight, starMat };

    // Raycaster for click
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const handleClick = (e) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(atomGroup, true);
      if (intersects.length > 0 && onAtomClick) onAtomClick();
    };
    renderer.domElement.addEventListener('click', handleClick);
    renderer.domElement.style.cursor = 'pointer';

    // Mouse move for parallax
    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const my = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      sceneRef.current.mouseX = mx;
      sceneRef.current.mouseY = my;
    };
    renderer.domElement.addEventListener('mousemove', handleMouseMove);

    // Animation
    const clock = new THREE.Clock();
    let animId;
    sceneRef.current.phase = 'intro';
    sceneRef.current.expandProgress = 0;
    sceneRef.current.mouseX = 0;
    sceneRef.current.mouseY = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const dt = clock.getDelta();
      const s = sceneRef.current;

      // Stars rotation
      stars.rotation.y = t * 0.005;
      stars.rotation.x = t * 0.002;
      nebula.rotation.y = t * 0.008;

      // Camera parallax
      camera.position.x += (s.mouseX * 0.5 - camera.position.x) * 0.02;
      camera.position.y += (-s.mouseY * 0.3 - camera.position.y) * 0.02;
      camera.lookAt(0, 0, 0);

      if (s.phase === 'intro' || s.phase === 'idle') {
        // Atom entrance: scale up and move forward
        const targetScale = 1;
        const targetZ = 0;
        atomGroup.scale.setScalar(THREE.MathUtils.lerp(atomGroup.scale.x, targetScale, 0.02));
        atomGroup.position.z = THREE.MathUtils.lerp(atomGroup.position.z, targetZ, 0.02);
        if (atomGroup.scale.x > 0.95) s.phase = 'idle';

        // Atom gentle rotation
        atomGroup.rotation.y = t * 0.15;
        atomGroup.rotation.x = Math.sin(t * 0.1) * 0.1;

        // Nucleus pulse
        const pulse = 1 + Math.sin(t * 2.5) * 0.06;
        nucleusCore.scale.setScalar(pulse);
        nucleusWire.scale.setScalar(pulse * 1.1);
        nucleusWire.rotation.y = t * 0.5;
        nucleusWire.rotation.x = t * 0.3;
        glow.scale.setScalar(pulse * 1.5 + Math.sin(t * 1.5) * 0.1);
        glowMat.opacity = 0.06 + Math.sin(t * 2) * 0.03;

        // Point light pulse
        pointLight.intensity = 2.5 + Math.sin(t * 2) * 0.5;

        // Electrons orbit
        electrons.forEach((e, i) => {
          const angle = t * e.speed + (i * Math.PI * 2 / 3);
          const r = ringConfigs[i].radius;
          const rot = ringConfigs[i].rotation;
          // Calculate position on the orbit ring
          let x = Math.cos(angle) * r;
          let y = Math.sin(angle) * r;
          let z = 0;
          // Apply rotation
          const euler = new THREE.Euler(rot[0], rot[1], rot[2]);
          const vec = new THREE.Vector3(x, y, z).applyEuler(euler);
          e.mesh.position.copy(vec);
        });

        // Ring subtle animation
        rings.forEach((ring, i) => {
          ring.rotation.z += 0.001 * (i + 1);
        });
      }

      if (s.phase === 'expanding') {
        s.expandProgress = Math.min(s.expandProgress + 0.015, 1);
        const ep = s.expandProgress;

        // Atom scale up and fade
        atomGroup.scale.setScalar(1 + ep * 5);
        nucleusCoreMat.opacity = Math.max(0, 0.9 - ep * 1.5);
        nucleusWireMat.opacity = Math.max(0, 0.4 - ep);
        glowMat.opacity = Math.max(0, 0.08 - ep * 0.1);
        rings.forEach(r => { r.material.opacity = Math.max(0, 0.25 - ep * 0.4); });
        electrons.forEach(e => {
          e.mesh.scale.setScalar(1 + ep * 3);
          e.mesh.material.opacity = Math.max(0, 1 - ep * 2);
          e.mesh.material.transparent = true;
        });

        // Burst particles
        burstMat.opacity = Math.max(0, 0.8 - ep * 0.8);
        const bPos = burstGeo.attributes.position.array;
        for (let i = 0; i < burstCount; i++) {
          bPos[i * 3] += burstVel[i * 3] * (1 + ep * 2);
          bPos[i * 3 + 1] += burstVel[i * 3 + 1] * (1 + ep * 2);
          bPos[i * 3 + 2] += burstVel[i * 3 + 2] * (1 + ep * 2);
        }
        burstGeo.attributes.position.needsUpdate = true;

        // Background fade to light
        const bgColor = new THREE.Color(0x0a1a1a).lerp(new THREE.Color(0xF5F5F0), ep);
        renderer.setClearColor(bgColor);
        starMat.opacity = Math.max(0, 0.7 - ep);

        // Camera zoom
        camera.position.z = THREE.MathUtils.lerp(12, 2, ep * 0.5);
        pointLight.intensity = Math.max(0, 3 - ep * 3);

        if (ep >= 1) s.phase = 'done';
      }

      if (s.phase === 'skipped') {
        renderer.setClearColor(0xF5F5F0);
        starMat.opacity = 0;
        atomGroup.visible = false;
        nebulaMat.opacity = 0;
        s.phase = 'done';
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const w = container.clientWidth, h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('click', handleClick);
      renderer.domElement.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animId);
      renderer.dispose();
      container.contains(renderer.domElement) && container.removeChild(renderer.domElement);
    };
  }, [onAtomClick]);

  // Phase change effect
  useEffect(() => {
    if (phase === 'expanding' && sceneRef.current.phase !== 'expanding') {
      sceneRef.current.phase = 'expanding';
      sceneRef.current.expandProgress = 0;
    }
    if (phase === 'skipped') {
      sceneRef.current.phase = 'skipped';
    }
  }, [phase]);

  return <div ref={containerRef} className={className} style={{ width: '100%', height: '100%' }} />;
}

// ===================== FLOWING WAVE SCENE =====================
export function WaveScene({ className = '', variant = 'dashboard' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const w = container.clientWidth, h = container.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 100);
    camera.position.set(0, 2, 5);
    camera.lookAt(0, 0, 0);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight.position.set(5, 5, 5);
    scene.add(dirLight);

    // Wave mesh
    const planeGeo = new THREE.PlaneGeometry(14, 10, 80, 80);
    planeGeo.rotateX(-Math.PI / 2.5);
    const colors = variant === 'comfort'
      ? { main: 0xFFD1DC, emissive: 0xFFD1DC }
      : { main: 0x2A4F4F, emissive: 0x1a3a3a };
    const planeMat = new THREE.MeshPhongMaterial({
      color: colors.main, emissive: colors.emissive, emissiveIntensity: 0.1,
      transparent: true, opacity: 0.15, shininess: 80, side: THREE.DoubleSide,
      wireframe: false
    });
    const plane = new THREE.Mesh(planeGeo, planeMat);
    plane.position.y = -1;
    scene.add(plane);

    // Wireframe overlay
    const wireGeo = planeGeo.clone();
    const wireMat = new THREE.MeshBasicMaterial({ color: colors.main, wireframe: true, transparent: true, opacity: 0.06 });
    const wire = new THREE.Mesh(wireGeo, wireMat);
    wire.position.y = -1;
    scene.add(wire);

    // Floating shapes
    const shapes = [];
    const shapeData = [
      { geo: new THREE.IcosahedronGeometry(0.2, 0), pos: [-3, 0.5, -1], color: 0x8DA399 },
      { geo: new THREE.OctahedronGeometry(0.15), pos: [3, 1, -2], color: 0xE6B8A2 },
      { geo: new THREE.TetrahedronGeometry(0.18), pos: [-1, 1.5, -3], color: 0x2A4F4F },
      { geo: new THREE.TorusGeometry(0.15, 0.05, 8, 16), pos: [2, 0.8, 0], color: 0x8DA399 },
    ];
    shapeData.forEach(sd => {
      const mat = new THREE.MeshBasicMaterial({ color: sd.color, wireframe: true, transparent: true, opacity: 0.2 });
      const mesh = new THREE.Mesh(sd.geo, mat);
      mesh.position.set(...sd.pos);
      scene.add(mesh);
      shapes.push(mesh);
    });

    // Particles
    const partCount = 200;
    const partGeo = new THREE.BufferGeometry();
    const partPos = new Float32Array(partCount * 3);
    for (let i = 0; i < partCount; i++) {
      partPos[i * 3] = (Math.random() - 0.5) * 14;
      partPos[i * 3 + 1] = Math.random() * 3;
      partPos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    partGeo.setAttribute('position', new THREE.BufferAttribute(partPos, 3));
    const partMat = new THREE.PointsMaterial({ color: colors.main, size: 0.03, transparent: true, opacity: 0.4 });
    scene.add(new THREE.Points(partGeo, partMat));

    const clock = new THREE.Clock();
    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Animate wave vertices
      const pos = planeGeo.attributes.position;
      const wirePos = wireGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const wave = Math.sin(x * 0.5 + t * 0.8) * 0.3 + Math.sin(z * 0.4 + t * 0.6) * 0.2 + Math.sin((x + z) * 0.3 + t) * 0.15;
        pos.setY(i, wave);
        wirePos.setY(i, wave);
      }
      pos.needsUpdate = true;
      wirePos.needsUpdate = true;

      shapes.forEach((s, i) => {
        s.rotation.x += 0.005 * (i + 1);
        s.rotation.y += 0.003 * (i + 1);
        s.position.y = shapeData[i].pos[1] + Math.sin(t * 0.5 + i) * 0.3;
      });

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const nw = container.clientWidth, nh = container.clientHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      renderer.dispose();
      container.contains(renderer.domElement) && container.removeChild(renderer.domElement);
    };
  }, [variant]);

  return <div ref={containerRef} className={className} style={{ width: '100%', height: '100%' }} />;
}

// ===================== SIMPLE PARTICLE SCENE =====================
export function ThreeParticleScene({ variant = 'intro', className = '' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const w = container.clientWidth, h = container.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 100);
    camera.position.z = 8;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);

    const count = variant === 'comfort' ? 600 : 300;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const comfortPalette = [new THREE.Color('#FFD1DC'), new THREE.Color('#E0F7FA'), new THREE.Color('#DDA0DD')];
    const defaultPalette = [new THREE.Color('#2A4F4F'), new THREE.Color('#8DA399'), new THREE.Color('#E6B8A2')];
    const pal = variant === 'comfort' ? comfortPalette : defaultPalette;

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 15;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 3;
      const c = pal[Math.floor(Math.random() * pal.length)];
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({ size: 0.04, vertexColors: true, transparent: true, opacity: 0.5, sizeAttenuation: true });
    const points = new THREE.Points(geometry, mat);
    scene.add(points);

    // Shapes
    const shapes = [
      { geo: new THREE.IcosahedronGeometry(0.3, 1), pos: [-3, 1, -2] },
      { geo: new THREE.OctahedronGeometry(0.25), pos: [3, -1, -1] },
      { geo: new THREE.TorusGeometry(0.2, 0.08, 8, 16), pos: [0, 2, -3] },
    ];
    const sColors = variant === 'comfort' ? ['#FFD1DC', '#E0F7FA', '#DDA0DD'] : ['#2A4F4F', '#8DA399', '#E6B8A2'];
    const meshes = shapes.map((s, i) => {
      const m = new THREE.Mesh(s.geo, new THREE.MeshBasicMaterial({ color: sColors[i], wireframe: true, transparent: true, opacity: 0.15 }));
      m.position.set(...s.pos);
      scene.add(m);
      return m;
    });

    const clock = new THREE.Clock();
    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      points.rotation.y = t * 0.02;
      meshes.forEach((m, i) => { m.rotation.x += 0.003; m.rotation.z += 0.002; m.position.y = shapes[i].pos[1] + Math.sin(t * 0.5 + i) * 0.3; });
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const nw = container.clientWidth, nh = container.clientHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      renderer.dispose();
      container.contains(renderer.domElement) && container.removeChild(renderer.domElement);
    };
  }, [variant]);

  return <div ref={containerRef} className={className} style={{ width: '100%', height: '100%' }} />;
}
