import React, { useRef, useEffect, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import Sidebar from '../components/Sidebar';

export default function MapPage() {
  const mapRef = useRef(null);
  const [map, setMap] = useState(null);
  const [routePopup, setRoutePopup] = useState(null);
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
  const handleShowRouteResult = (e) => {
    const data = e.detail;
    if (!map) return;

    if (routePopup) {
      routePopup.remove();
      setRoutePopup(null);
    }

    if (!data.route || data.route.length === 0) {
      return;
    }

    
    const firstStop = data.route[0];
    const centerLngLat = [firstStop.lon ?? firstStop.boylam, firstStop.lat ?? firstStop.enlem];
    if (centerLngLat) {
      map.flyTo({ center: centerLngLat, zoom: 14 });
    }


    let routeHtml = '<div style="font-family: Segoe UI; max-width: 300px; color: black;">';
    routeHtml += `<strong>Rota Bilgisi</strong><br/>`;
    if (data.userMessage) {
      routeHtml += `<small style="color:gray;">${data.userMessage}</small><br/><br/>`;
    }

    routeHtml += '<ol style="padding-left: 20px; margin: 0;">';

    data.route.forEach((step, i) => {
    
      let actionIcon = '';
      if (step.action === 'binis') actionIcon = '🟢'; 
      else if (step.action === 'inis') actionIcon = '🔴'; 
      else if (step.action === 'aktarma') actionIcon = '🔄';

      
      const hatlar = (step.busLines && step.busLines.length > 0) ? step.busLines.join(', ') : 'Yok';

      routeHtml += `
        <li style="margin-bottom: 8px;">
          <div style="font-weight: bold; font-size: 14px;">
            ${actionIcon} ${step.stopName} (${step.stopId || ''})
          </div>
          <div style="font-size: 13px; color: #444;">
            Hatlar: ${hatlar} <br/>
            Varış: ${step.arrivalTime || '-'} - Kalkış: ${step.departureTime || '-'}
          </div>
          <a href="https://www.google.com/maps/dir/?api=1&destination=${step.lat},${step.lon}" target="_blank" style="font-size: 12px; color: #2563eb; margin-top: 2px; display: inline-block;">
            📍 Yol Tarifi Al
          </a>
        </li>
      `;
    });

    routeHtml += '</ol></div>';

    const popup = new maplibregl.Popup({ offset: 15 })
      .setLngLat(centerLngLat)
      .setHTML(routeHtml)
      .addTo(map);

    setRoutePopup(popup);
  };

  window.addEventListener('showRouteResult', handleShowRouteResult);
  return () => window.removeEventListener('showRouteResult', handleShowRouteResult);
}, [map, routePopup]);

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
                hatlar: stop.routes_passing || ''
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

            if (!map.getLayer('clusters')) {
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
            }

            if (!map.getLayer('cluster-count')) {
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
            }

            if (!map.getLayer('unclustered-point')) {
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
            }
          }

        
          map.on('click', 'unclustered-point', (e) => {
            const f = e.features[0];
            const coordinates = f.geometry.coordinates.slice();
            const { name, durakKodu, hatlar } = f.properties;

            const popupHTML = `
              <div style="font-family: 'Segoe UI'; color: black;">
                <div style="font-weight: bold; font-size: 14px;">${name} (${durakKodu})</div>
                <div style="font-size: 13px; margin-top: 4px;">
                  <strong>Gecen Hatlar:</strong> ${hatlar || 'Yok'}
                </div>
                <a href="https://www.google.com/maps/dir/?api=1&destination=${coordinates[1]},${coordinates[0]}" target="_blank" style="font-size: 13px; color: #2563eb; margin-top: 4px; display: block;">
                  📍 Yol Tarifi Al
                </a>
              </div>
            `;

            new maplibregl.Popup({ offset: 15 })
              .setLngLat(coordinates)
              .setHTML(popupHTML)
              .addTo(map);
          });

          
          map.on('mouseenter', 'unclustered-point', () => {
            map.getCanvas().style.cursor = 'pointer';
          });
          map.on('mouseleave', 'unclustered-point', () => {
            map.getCanvas().style.cursor = '';
          });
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
      const { points, direction } = e.detail;
      if (!map || !mapReady || !points || points.length === 0) return;

      
      if (map.getLayer('route-gidis')) map.removeLayer('route-gidis');
      if (map.getSource('route-gidis-source')) map.removeSource('route-gidis-source');
      if (map.getLayer('route-donus')) map.removeLayer('route-donus');
      if (map.getSource('route-donus-source')) map.removeSource('route-donus-source');

      
      const gidisCoords = points
        .filter(p => p.yon === '0' || p.yon === 0)
        .map(p => [parseFloat(p.boylam ?? p.lon ?? p.longitude), parseFloat(p.enlem ?? p.lat ?? p.latitude)]);

      const donusCoords = points
        .filter(p => p.yon === '1' || p.yon === 1)
        .map(p => [parseFloat(p.boylam ?? p.lon ?? p.longitude), parseFloat(p.enlem ?? p.lat ?? p.latitude)]);

      if (gidisCoords.length > 0) {
        map.addSource('route-gidis-source', {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: gidisCoords }
          }
        });
        map.addLayer({
          id: 'route-gidis',
          type: 'line',
          source: 'route-gidis-source',
          paint: {
            'line-color': '#607c12ff',
            'line-width': 4
          }
        });
      }

      if (donusCoords.length > 0) {
        map.addSource('route-donus-source', {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: donusCoords }
          }
        });
        map.addLayer({
          id: 'route-donus',
          type: 'line',
          source: 'route-donus-source',
          paint: {
            'line-color': '#87041cff',
            'line-width': 4,
            'line-dasharray': [1, 1]
          }
        });
      }

     
      const centerCoord = direction === 0 ? gidisCoords[0] : donusCoords[0];
      if (centerCoord) {
        map.flyTo({
          center: centerCoord,
          zoom: 13,
          speed: 1.4
        });
      }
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
