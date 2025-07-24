import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry';
import Sidebar from '../components/Sidebar';

export default function MapPage() {
  const containerRef = useRef(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 15);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    containerRef.current.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1);
    scene.add(ambientLight);

    // Dünya
    const textureLoader = new THREE.TextureLoader();
    const earthTexture = textureLoader.load('https://threejs.org/examples/textures/land_ocean_ice_cloud_2048.jpg');
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(5, 64, 64),
      new THREE.MeshStandardMaterial({ map: earthTexture })
    );
    scene.add(globe);

    // Otobüs ve yazı grubu
    const busGroup = new THREE.Group();

    const bus = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.3, 0.2),
      new THREE.MeshStandardMaterial({ color: 'yellow' })
    );
    busGroup.add(bus);

    // Fontu CDN'den yükle
    const fontLoader = new FontLoader();
    fontLoader.load('https://threejs.org/examples/fonts/helvetiker_regular.typeface.json', (font) => {
      const textGeometry = new TextGeometry('Otobüsüm nerede?', {
        font: font,
        size: 0.15,
        height: 0.03,
      });

      const textMaterial = new THREE.MeshStandardMaterial({ color: 'white' });
      const textMesh = new THREE.Mesh(textGeometry, textMaterial);
      textMesh.position.set(-1.2, 0.4, 0); // Otobüsün arkasına hizalanıyor
      busGroup.add(textMesh);
    });

    scene.add(busGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    let angle = 0;
    const radius = 5.5;

    function animate() {
      requestAnimationFrame(animate);
      angle += 0.01;
      busGroup.position.x = radius * Math.cos(angle);
      busGroup.position.z = radius * Math.sin(angle);
      busGroup.lookAt(globe.position);
      controls.update();
      renderer.render(scene, camera);
    }

    animate();

    return () => {
      renderer.dispose();
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <Sidebar isOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          style={{
            position: 'absolute',
            top: '20px',
            left: '20px',
            zIndex: 20,
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Menü
        </button>
      )}
    </div>
  );
}
