// src/pages/StopsPage.jsx
import React, { useRef, useEffect, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import Sidebar from '../components/Sidebar';

export default function StopsPage() {
  const mapContainer = useRef(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://api.maptiler.com/maps/streets/style.json?key=ziVG2z1Oc1yXxfEJdVvA',
      center: [0, 20],
      zoom: 1.3,
      projection: 'globe'
    });

    map.once('load', async () => {
      map.flyTo({
        center: [27.1428, 38.4237],
        zoom: 13,
        speed: 1.2,
        curve: 1.8,
        easing: (t) => t,
        essential: true
      });

      try {
        const res = await fetch('http://localhost:3001/api/uzak-duraklar');
        const data = await res.json();

        const geojson = {
          type: 'FeatureCollection',
          features: data.map((stop) => ({
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [parseFloat(stop.BOYLAM), parseFloat(stop.ENLEM)]
            },
            properties: {
              name: stop.DURAK_ADI
            }
          }))
        };

        map.addSource('stops', {
          type: 'geojson',
          data: geojson,
          cluster: true,
          clusterMaxZoom: 14,
          clusterRadius: 50
        });

        map.addLayer({
          id: 'clusters',
          type: 'circle',
          source: 'stops',
          filter: ['has', 'point_count'],
          paint: {
            'circle-color': '#1E90FF',
            'circle-radius': ['step', ['get', 'point_count'], 20, 10, 30, 30, 40]
          }
        });

        map.addLayer({
          id: 'cluster-count',
          type: 'symbol',
          source: 'stops',
          filter: ['has', 'point_count'],
          layout: {
            'text-field': '{point_count_abbreviated}',
            'text-font': ['Open Sans Bold'],
            'text-size': 12
          }
        });

        map.addLayer({
          id: 'unclustered-point',
          type: 'circle',
          source: 'stops',
          filter: ['!', ['has', 'point_count']],
          paint: {
            'circle-color': '#00CED1',
            'circle-radius': 6
          }
        });

        map.on('click', 'clusters', (e) => {
          const features = map.queryRenderedFeatures(e.point, {
            layers: ['clusters']
          });
          const clusterId = features[0].properties.cluster_id;
          map.getSource('stops').getClusterExpansionZoom(clusterId, (err, zoom) => {
            if (err) return;
            map.easeTo({
              center: features[0].geometry.coordinates,
              zoom
            });
          });
        });

        map.on('click', 'unclustered-point', (e) => {
          const coordinates = e.features[0].geometry.coordinates.slice();
          const name = e.features[0].properties.name;

          new maplibregl.Popup()
            .setLngLat(coordinates)
            .setHTML(`<strong>${name}</strong>`)
            .addTo(map);
        });

        map.on('mouseenter', 'clusters', () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', 'clusters', () => {
          map.getCanvas().style.cursor = '';
        });

      } catch (err) {
        console.error('API fetch error:', err);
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
