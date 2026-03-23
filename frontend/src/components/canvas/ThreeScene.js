import { useRef, useEffect } from 'react';
import * as THREE from 'three';

export function ThreeParticleScene({ variant = 'intro', className = '' }) {
  const containerRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.z = 8;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);

    // Particles
    const count = variant === 'intro' ? 2000 : variant === 'comfort' ? 800 : 400;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palettes = {
      intro: [new THREE.Color('#2A4F4F'), new THREE.Color('#8DA399'), new THREE.Color('#E6B8A2')],
      dashboard: [new THREE.Color('#2A4F4F'), new THREE.Color('#8DA399')],
      comfort: [new THREE.Color('#FFD1DC'), new THREE.Color('#E0F7FA'), new THREE.Color('#DDA0DD'), new THREE.Color('#FFFDD0')],
      role: [new THREE.Color('#2A4F4F'), new THREE.Color('#8DA399'), new THREE.Color('#E6B8A2')],
    };
    const palette = palettes[variant] || palettes.intro;

    for (let i = 0; i < count; i++) {
      const r = variant === 'intro' ? 3 + Math.random() * 5 : (Math.random() - 0.5) * 20;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      if (variant === 'intro') {
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);
      } else {
        positions[i * 3] = (Math.random() - 0.5) * 20;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 15;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 3;
      }

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: variant === 'comfort' ? 0.06 : 0.04,
      vertexColors: true,
      transparent: true,
      opacity: variant === 'dashboard' ? 0.4 : 0.8,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // Floating wireframe shapes
    const shapes = [];
    const shapeGeos = [
      new THREE.IcosahedronGeometry(0.4, 1),
      new THREE.OctahedronGeometry(0.3),
      new THREE.TorusGeometry(0.3, 0.1, 8, 16),
    ];
    const shapePositions = [[-3, 1, -2], [3, -1, -1], [0, 2, -3]];
    const shapeColors = variant === 'comfort'
      ? ['#FFD1DC', '#E0F7FA', '#DDA0DD']
      : ['#2A4F4F', '#8DA399', '#E6B8A2'];

    shapePositions.forEach((pos, i) => {
      const mat = new THREE.MeshBasicMaterial({
        color: shapeColors[i % shapeColors.length],
        wireframe: true,
        transparent: true,
        opacity: 0.15,
      });
      const mesh = new THREE.Mesh(shapeGeos[i % shapeGeos.length], mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      scene.add(mesh);
      shapes.push(mesh);
    });

    // Animation
    const clock = new THREE.Clock();
    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      points.rotation.y = t * (variant === 'intro' ? 0.05 : 0.02);
      points.rotation.x = Math.sin(t * 0.03) * 0.1;

      // Float particles slightly
      const posArr = geometry.attributes.position.array;
      for (let i = 0; i < Math.min(count, 500); i++) {
        posArr[i * 3 + 1] += Math.sin(t * 0.3 + i * 0.1) * 0.001;
      }
      geometry.attributes.position.needsUpdate = true;

      shapes.forEach((mesh, i) => {
        mesh.rotation.x += 0.003;
        mesh.rotation.z += 0.002;
        mesh.position.y = shapePositions[i][1] + Math.sin(t * 0.5 + i) * 0.4;
      });

      renderer.render(scene, camera);
    };
    animate();

    // Resize handler
    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animRef.current) cancelAnimationFrame(animRef.current);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      shapeGeos.forEach(g => g.dispose());
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant]);

  return <div ref={containerRef} className={className} style={{ width: '100%', height: '100%' }} />;
}
