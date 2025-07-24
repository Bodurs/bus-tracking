// src/pages/RoutesPage.jsx
import React, { useRef, useEffect, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import Sidebar from '../components/Sidebar';

export default function RoutesPage() {
  const mapContainer = useRef(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://api.maptiler.com/maps/streets/style.json?key=ziVG2z1Oc1yXxfEJdVvA',
      center: [27.1428, 38.4237],
      zoom: 13,
      projection: 'globe'
    });

    map.on('load', async () => {
      try {
        const res = await fetch('http://localhost:3001/api/guzergah/18'); // HAT KODU sabit: 18
        const data = await res.json();

        const coordinates = data.map(stop => [
          parseFloat(stop.BOYLAM),
          parseFloat(stop.ENLEM)
        ]);

        map.addSource('guzergah', {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: {
              type: 'LineString',
              coordinates: coordinates
            }
          }
        });

        map.addLayer({
          id: 'guzergah-layer',
          type: 'line',
          source: 'guzergah',
          layout: {
            'line-join': 'round',
            'line-cap': 'round'
          },
          paint: {
            'line-color': '#ff0000',
            'line-width': 4
          }
        });
      } catch (err) {
        console.error('Güzergah çizilemedi:', err);
      }
    });

    return () => map.remove();
  }, []);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <Sidebar isOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div ref={mapContainer} style={{ width: '100%', height: '100%' }} />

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
