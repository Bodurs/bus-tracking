import React, { useRef, useEffect, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import Sidebar from '../components/Sidebar';

export default function MapPage() {
  const mapRef = useRef(null);
  const [map, setMap] = useState(null);
  const [activeLayer, setActiveLayer] = useState('home');
  const [mapReady, setMapReady] = useState(false);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [hasZoomedToStops, setHasZoomedToStops] = useState(false);

  useEffect(() => {
    const newMap = new maplibregl.Map({
      container: mapRef.current,
      style: 'https://api.maptiler.com/maps/streets/style.json?key=ziVG2z1Oc1yXxfEJdVvA',
      center: [27.0, 38.5],
      zoom: 5,
      projection: 'globe'
    });

    newMap.on('load', () => {
      setMap(newMap);
      setMapReady(true);
    });

    return () => newMap.remove();
  }, []);

  useEffect(() => {
    if (!map || !mapReady) return;

    const clearLayers = () => {
      const layerIds = ['clusters', 'cluster-count', 'unclustered-point', 'route-gidis', 'route-donus'];
      const sourceIds = ['stops', 'route-gidis-source', 'route-donus-source'];

      layerIds.forEach(id => {
        if (map.getLayer(id)) map.removeLayer(id);
      });
      sourceIds.forEach(id => {
        if (map.getSource(id)) map.removeSource(id);
      });
    };

    clearLayers();

    if (activeLayer === 'home') {
      map.flyTo({ center: [27.0, 38.5], zoom: 5 });
      return;
    }

    if (activeLayer === 'stops') {
      if (!hasZoomedToStops) {
        map.flyTo({ center: [27.1428, 38.4237], zoom: 13 });
        setHasZoomedToStops(true);
      }

      fetch('http://localhost:3001/api/stops')
        .then(res => res.json())
        .then(data => {
          const geojson = {
            type: 'FeatureCollection',
            features: data.map(stop => ({
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [parseFloat(stop.stop_lon), parseFloat(stop.stop_lat)]
              },
              properties: {
                durakKodu: stop.stop_id?.toString() || '',
                name: stop.stop_name || '',
                hatlar: stop.DURAKTAN_GECEN_HATLAR || '' // Eğer varsa backend'de bu alan yoksa kaldırabilirsin
              }
            }))
          };

          if (map.getSource('stops')) {
            map.getSource('stops').setData(geojson);
          } else {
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

            map.on('click', 'unclustered-point', (e) => {
              const f = e.features[0];
              const coordinates = f.geometry.coordinates.slice();
              const { name, durakKodu } = f.properties;

              const popupHTML = `
                <div style="font-family: 'Segoe UI'; color: black;">
                  <div style="font-weight: bold; font-size: 14px;">${name} (${durakKodu})</div>
                  <a href="https://www.google.com/maps/dir/?api=1&destination=${coordinates[1]},${coordinates[0]}" target="_blank" style="font-size: 13px; color: #2563eb;">
                    📍 Yol Tarifi Al
                  </a>
                </div>
              `;

              new maplibregl.Popup({ offset: 15 })
                .setLngLat(coordinates)
                .setHTML(popupHTML)
                .addTo(map);
            });
          }
        })
        .catch(err => {
          console.error('Duraklar yüklenirken hata:', err);
        });
    }
  }, [mapReady, map, activeLayer, hasZoomedToStops]);

  useEffect(() => {
    const handleZoomToDurak = (e) => {
      const { lat, lon, durakAdi, durakId } = e.detail;
      if (map) {
        map.flyTo({
          center: [lon, lat],
          zoom: 17,
          speed: 1.2
        });

        if (selectedMarker) selectedMarker.remove();

        const popupHTML = `
          <div style="font-family: 'Segoe UI'; color: black;">
            <div style="font-weight: bold; font-size: 14px;">${durakAdi} (${durakId})</div>
            <a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}" target="_blank" style="font-size: 13px; color: #2563eb;">
              📍 Yol Tarifi Al
            </a>
          </div>
        `;

        const popup = new maplibregl.Popup({ offset: 15 })
          .setLngLat([lon, lat])
          .setHTML(popupHTML)
          .addTo(map);

        const marker = new maplibregl.Marker({ color: '#FF0000' })
          .setLngLat([lon, lat])
          .setPopup(popup)
          .addTo(map);

        setSelectedMarker(marker);
      }
    };

    window.addEventListener('zoomToDurak', handleZoomToDurak);
    return () => window.removeEventListener('zoomToDurak', handleZoomToDurak);
  }, [map, selectedMarker]);

  useEffect(() => {
    const handleDrawRoute = (e) => {
      const { coordinates } = e.detail;
      if (!map || !mapReady || !coordinates.length) return;

      if (map.getLayer('route-gidis')) map.removeLayer('route-gidis');
      if (map.getSource('route-gidis-source')) map.removeSource('route-gidis-source');
      if (map.getLayer('route-donus')) map.removeLayer('route-donus');
      if (map.getSource('route-donus-source')) map.removeSource('route-donus-source');

      const gidisCoords = coordinates.filter(c => c.yon === '1' || c.yon === 1).map(c => [parseFloat(c.boylam), parseFloat(c.enlem)]);
      const donusCoords = coordinates.filter(c => c.yon === '2' || c.yon === 2).map(c => [parseFloat(c.boylam), parseFloat(c.enlem)]);

      if (gidisCoords.length) {
        map.addSource('route-gidis-source', {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: {
              type: 'LineString',
              coordinates: gidisCoords
            }
          }
        });

        map.addLayer({
          id: 'route-gidis',
          type: 'line',
          source: 'route-gidis-source',
          paint: {
            'line-color': '#007bff',
            'line-width': 4
          }
        });
      }

      if (donusCoords.length) {
        map.addSource('route-donus-source', {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: {
              type: 'LineString',
              coordinates: donusCoords
            }
          }
        });

        map.addLayer({
          id: 'route-donus',
          type: 'line',
          source: 'route-donus-source',
          paint: {
            'line-color': '#dc3545',
            'line-width': 4,
            'line-dasharray': [2, 2]
          }
        });
      }

      map.flyTo({ center: gidisCoords[0] || donusCoords[0], zoom: 13 });
    };

    window.addEventListener('drawRoute', handleDrawRoute);
    return () => window.removeEventListener('drawRoute', handleDrawRoute);
  }, [map, mapReady]);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <Sidebar setActiveLayer={setActiveLayer} activeLayer={activeLayer} />
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
}
