import React, { useState, useEffect, useRef } from 'react';
import {
  FaHome,
  FaMapMarkedAlt,
  FaBusAlt,
  FaRoute,
  FaMoon
} from 'react-icons/fa';
import { MdNotificationsActive, MdSwapHoriz } from 'react-icons/md';

const Sidebar = ({ setActiveLayer, activeLayer }) => {
  const [active, setActive] = useState('home');
  const [searchTerm, setSearchTerm] = useState('');
  const [duraklar, setDuraklar] = useState([]);
  const [selectedDurak, setSelectedDurak] = useState(null);
  const [hatlar, setHatlar] = useState([]);
  const [selectedBusLine, setSelectedBusLine] = useState(null);
  const [direction, setDirection] = useState(0); // 0 = gidiş, 1 = dönüş
  const [duyurular, setDuyurular] = useState([]);
  const panelRef = useRef(null);
  const [selectedRoutePoints, setSelectedRoutePoints] = useState([]);

  
  const [startAddress, setStartAddress] = useState('');
  const [endAddress, setEndAddress] = useState('');
  const [routeResult, setRouteResult] = useState(null);
  const [routeMessage, setRouteMessage] = useState(null);

  const menuItems = [
    { id: 'home', icon: <FaHome />, title: 'Anasayfa', layer: 'home' },
    { id: 'bus', icon: <FaBusAlt />, title: 'Otobüsler', layer: 'buses' },
    { id: 'map', icon: <FaMapMarkedAlt />, title: 'Duraklar', layer: 'stops' },
    { id: 'route', icon: <FaRoute />, title: 'Güzergahlar', layer: 'routes' },
    { id: 'announcements', icon: <MdNotificationsActive />, title: 'Duyurular', layer: null }
  ];
useEffect(() => {
  const item = menuItems.find(i => i.id === active);
  if (item) {
    document.title = item.title + ' - Otobüs Takip';

    // Favicon değiştirme
    const favicon = document.querySelector("link[rel~='icon']");
    if (favicon) {
      // Örneğin icon dosya isimlerini id'ye göre ayarla
      favicon.href = `/favicon-${item.id}.ico`;
    }
  } else {
    document.title = 'Otobüs Takip';
  }
}, [active]);

  useEffect(() => {
    setSearchTerm('');
    setSelectedDurak(null);
    setSelectedBusLine(null);
    setDirection(0);
    setRouteResult(null);
    setRouteMessage(null);
    setStartAddress('');
    setEndAddress('');

    if (active === 'map') {
      fetch('http://localhost:3001/api/stops')
        .then(res => res.json())
        .then(data => {
          const uniqueStopsMap = new Map();
          data.forEach(stop => {
            if (!uniqueStopsMap.has(stop.stop_id)) {
              uniqueStopsMap.set(stop.stop_id, stop);
            }
          });
          setDuraklar(Array.from(uniqueStopsMap.values()));
        })
        .catch(() => setDuraklar([]));
    } else if (active === 'bus' ) {
      fetch('http://localhost:3001/api/routes')
        .then(res => res.json())
        .then(setHatlar)
        .catch(() => setHatlar([]));
    } else if (active === 'announcements') {
      fetch('http://localhost:3001/api/duyurular')
        .then(res => res.json())
        .then(setDuyurular)
        .catch(() => setDuyurular([]));
    }
  }, [active]);

  const handleClick = (item) => {
    setActive(item.id);
    if (item.layer) setActiveLayer(item.layer);
  };

  const filteredDuraklar = duraklar.filter(d =>
    d.stop_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const uniqueDuraklar = filteredDuraklar.filter((durak, index, self) =>
    index === self.findIndex((d) => d.stop_id === durak.stop_id)
  );

  const filteredHatlar = hatlar.filter(h =>
    h.route_short_name?.toString().includes(searchTerm)
  );

  const fetchGuzergah = (route_short_name) => {
    const selectedHat = hatlar.find(h => h.route_short_name === route_short_name);
    if (!selectedHat) return;

    fetch(`http://localhost:3001/api/hat-detay/${selectedHat.route_id}?direction=${direction}`)
      .then(res => res.json())
      .then(data => {
        setSelectedBusLine({
          route_id: data.route_id,
          direction: data.direction,
          shape: data.shape,
          stops: data.stops,
          route_short_name: selectedHat.route_short_name,
          route_long_name: selectedHat.route_long_name,
        });

        const points = data.shape.map(p => ({
          enlem: p.lat,
          boylam: p.lon,
          yon: data.direction
        }));
        setSelectedRoutePoints(points);

        window.dispatchEvent(new CustomEvent('drawRoute', { detail: { points, direction: data.direction } }));

        if (data.stops.length > 0) {
          window.dispatchEvent(new CustomEvent('zoomToRoute', { detail: { coords: data.stops.map(s => ({ lat: s.stop_lat, lon: s.stop_lon })) } }));
        }
      })
      .catch(() => alert('Güzergah verisi alınamadı'));
  };

  const toggleDirection = () => {
    if (!selectedBusLine) return;
    const yeniDirection = direction === 0 ? 1 : 0;
    setDirection(yeniDirection);

    fetch(`http://localhost:3001/api/hat-detay/${selectedBusLine.route_id}?direction=${yeniDirection}`)
      .then(res => res.json())
      .then(data => {
        setSelectedBusLine(prev => ({
          ...prev,
          direction: yeniDirection,
          shape: data.shape,
          stops: data.stops,
        }));

        const points = data.shape.map(p => ({
          enlem: p.lat ?? p.shape_pt_lat,
          boylam: p.lon ?? p.shape_pt_lon,
          yon: yeniDirection
        }));

        setSelectedRoutePoints(points);

        window.dispatchEvent(new CustomEvent('drawRoute', { detail: { points, direction: yeniDirection } }));

        if (data.stops.length > 0) {
          window.dispatchEvent(new CustomEvent('zoomToRoute', { detail: { coords: data.stops.map(s => ({ lat: s.stop_lat, lon: s.stop_lon })) } }));
        }
      })
      .catch(() => alert('Güzergah verisi alınamadı'));
  };

  const handleDurakClick = (durak) => {
    setSelectedDurak(durak);
    window.dispatchEvent(new CustomEvent('zoomToDurak', {
      detail: {
        lat: durak.stop_lat,
        lon: durak.stop_lon,
        durakAdi: durak.stop_name,
        durakId: durak.stop_id
      }
    }));
  };

  // Yeni: adres tabanlı rota hesaplama
  const handleRouteCalculate = () => {
  if (!startAddress || !endAddress) {
    alert('Lütfen başlangıç ve varış adreslerini girin');
    return;
  }

  fetch(`http://localhost:3001/api/route?startAddress=${encodeURIComponent(startAddress)}&endAddress=${encodeURIComponent(endAddress)}`)
    .then(res => res.json())
    .then(data => {
      if (data.error) {
        alert(data.error);
        return;
      }

      if (data.type === 'direct') {
        const routeSteps = [
          {
            action: 'binis',
            stopName: data.startStop.stop_name,
            stopId: data.startStop.stop_id,
            busLines: [data.route.route_short_name],
            lat: data.startStop.stop_lat,
            lon: data.startStop.stop_lon,
            arrivalTime: '-',
            departureTime: '-',
          },
          {
            action: 'inis',
            stopName: data.endStop.stop_name,
            stopId: data.endStop.stop_id,
            busLines: [data.route.route_short_name],
            lat: data.endStop.stop_lat,
            lon: data.endStop.stop_lon,
            arrivalTime: '-',
            departureTime: '-',
          }
        ];

        window.dispatchEvent(new CustomEvent('showRouteResult', {
          detail: {
            route: routeSteps,
            userMessage: data.message
          }
        }));
      } else if (data.type === 'transfer_required') {
        const routeSteps = [
          {
            action: 'binis',
            stopName: data.startStop.stop_name,
            stopId: data.startStop.stop_id,
            busLines: [],
            lat: data.startStop.stop_lat,
            lon: data.startStop.stop_lon,
            arrivalTime: '-',
            departureTime: '-',
          },
          {
            action: 'inis',
            stopName: data.endStop.stop_name,
            stopId: data.endStop.stop_id,
            busLines: [],
            lat: data.endStop.stop_lat,
            lon: data.endStop.stop_lon,
            arrivalTime: '-',
            departureTime: '-',
          }
        ];

        window.dispatchEvent(new CustomEvent('showRouteResult', {
          detail: {
            route: routeSteps,
            userMessage: data.message
          }
        }));
      } else {
        alert('Rota bilgisi alınamadı.');
      }
    })
    .catch(err => {
      console.error(err);
      alert('Rota hesaplanırken hata oluştu.');
    });
};


  return (
    <>
      <div style={styles.menu}>
        {menuItems.map(item => (
          <div
            key={item.id}
            title={item.title}
            onClick={() => handleClick(item)}
            style={{
              ...styles.iconWrapper,
              backgroundColor: active === item.id ? '#374151' : 'transparent',
            }}
          >
            <div style={styles.icon}>{item.icon}</div>
          </div>
        ))}
      </div>

      {active === 'map' && (
        <div ref={panelRef} style={styles.floatingPanel}>
          <h3 style={styles.title}>Durak Arayın</h3>
          <input
            type="text"
            placeholder="Durak adı giriniz..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSelectedDurak(null);
            }}
            style={styles.searchInput}
          />
          <div style={styles.list}>
            {uniqueDuraklar.map((durak, idx) => (
              <div
                key={idx}
                style={styles.item}
                onClick={() => handleDurakClick(durak)}
              >
                📍 {durak.stop_name} ({durak.stop_id})
              </div>
            ))}
          </div>

          {selectedDurak && (
            <div style={styles.detailBox}>
              <h4>{selectedDurak.stop_name} ({selectedDurak.stop_id})</h4>
              <div><strong>Duraktan Geçen Hatlar:</strong></div>
              <div>{selectedDurak.DURAKTAN_GECEN_HATLAR || 'Bilgi yok'}</div>
            </div>
          )}
        </div>
      )}

      {(active === 'bus' ) && (
        <div style={styles.floatingPanel}>
          <h3 style={styles.title}>Otobüs Hatları</h3>
          <input
            type="text"
            placeholder="Hat arayın (örn: 5)"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={styles.searchInput}
          />
          <div style={styles.list}>
           {filteredHatlar.map((hat, idx) => (
  <React.Fragment key={idx}>
    <div
      style={{ ...styles.item, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
      onClick={() => fetchGuzergah(hat.route_short_name)}
    >
      <FaBusAlt style={{ color: 'red' }} />
      <span>{hat.route_short_name} - {hat.route_long_name}</span>
    </div>
    
    {selectedBusLine && selectedBusLine.route_short_name === hat.route_short_name && (
      <div style={{ ...styles.detailBox, marginLeft: '20px', marginTop: '4px', marginBottom: '8px' }}>
        

        <button
          onClick={toggleDirection}
          style={{
            marginBottom: '4px',
            padding: '2px 6px',
            backgroundColor: '#6b7280',
            color: 'white',
            borderRadius: '6px',
            border: 'none',
            fontWeight: 'bold',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '16px'
          }}
        >
          {direction === 0 ? 'Gidiş' : 'Dönüş'}
          <MdSwapHoriz style={{ margin: '0 6px', fontSize: 18 }} />
        </button>

        <div>
          <h5>Duraklar:</h5>
          <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
            {selectedBusLine.stops.length > 0
              ? selectedBusLine.stops.map((durak, idx) => (
                <div
                  key={idx}
                  style={{ padding: '4px 0', cursor: 'pointer' }}
                  onClick={() => handleDurakClick(durak)}
                >
                  {idx + 1}. {durak.stop_name} ({durak.stop_id})
                </div>
              ))
              : 'Durak bilgisi yok'}
          </div>
        </div>
      </div>
    )}
  </React.Fragment>
))}

          </div>

          
        </div>
      )}

      {active === 'route' && (
  <div style={styles.floatingPanel}>
    <h3 style={styles.title}>Rota Hesapla</h3>
    <div style={{ marginBottom: '8px' }}>
      <label style={{ color: 'black', fontWeight: 'bold' }}>Başlangıç Adresi: </label>
      <input
        type="text"
        value={startAddress}
        onChange={e => setStartAddress(e.target.value)}
        style={{
          width: '280px',
          marginBottom: '6px',
          backgroundColor: '#f9fafb', 
          color: '#111', 
          border: '1px solid #ccc',
          borderRadius: '6px',
          padding: '6px 8px',
          outline: 'none',
        }}
        placeholder="Örnek: Konak, İzmir"
      />
    </div>
  
          <div style={{ marginBottom: '12px' }}>
            <label style={{ color: 'black', fontWeight: 'bold' }}>Bitiş Adresi: </label>
            <input
              type="text"
              value={endAddress}
              onChange={e => setEndAddress(e.target.value)}
              style={{width: '280px',
          marginBottom: '6px',
          backgroundColor: '#f9fafb', 
          color: '#111', 
          border: '1px solid #ccc',
          borderRadius: '6px',
          padding: '6px 8px',
          outline: 'none',
        }}
        placeholder="Örnek: Bornova, İzmir"
            />
          </div>
          <button
            onClick={handleRouteCalculate}
            style={{
              padding: '8px 16px',
              backgroundColor: '#3a3a3aff',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              marginBottom: '12px',
            }}
          >
            Rota Hesapla
          </button>

          {routeMessage && (
            <div style={{ marginBottom: '8px', fontWeight: 'bold', color: '#2563eb' }}>
              {routeMessage}
            </div>
          )}

          {routeResult && (
            <div style={{ padding: '8px', backgroundColor: '#f0f4ff', borderRadius: '6px', maxHeight: '200px', overflowY: 'auto', fontSize: '12px' }}>
              <h4>Rota Detayları (Ham JSON):</h4>
              <pre style={{ whiteSpace: 'pre-wrap' }}>
                {JSON.stringify(routeResult, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {active === 'announcements' && (
        <div style={styles.floatingPanel}>
          <h3 style={styles.title}>📢 Duyurular</h3>
          {duyurular.length === 0 ? (
            <div>Yükleniyor...</div>
          ) : (
            <div style={styles.list}>
              {duyurular.map((d, i) => (
                <div key={i} style={styles.card}>
                  <div style={{ fontWeight: 'bold', color: '#1e40af', marginBottom: '6px' }}>
                    🚌 {d.HAT_NO}
                  </div>
                  <div style={{ fontSize: '14px', color: '#111827', marginBottom: '4px' }}>
                    {d.BASLIK}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>
                    ⏰ {d.BASLAMA_TARIHI?.split('T')[0] || 'Tarih yok'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};

const styles = {
  menu: {
    position: 'fixed',
    top: '10vh',
    left: '20px',
    height: '80vh',
    width: '40px',
    backgroundColor: '#323843ff',
    borderRadius: '20px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '20px',
    padding: '10px 0',
    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
    zIndex: 1000
  },

  iconWrapper: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    color: 'white',
    cursor: 'pointer',
  },
  icon: { fontSize: '18px' },
  floatingPanel: {
    position: 'absolute',
    top: '80px',
    left: '100px',
    width: '340px',
    maxHeight: '80vh',
    backgroundColor: '#fff',
    borderRadius: '12px',
    boxShadow: '0 6px 20px rgba(0,0,0,0.1)',
    padding: '16px',
    overflowY: 'auto',
    zIndex: 1001,
    fontFamily: 'Segoe UI'
  },
  title: {
    fontSize: '16px',
    fontWeight: 'bold',
    marginBottom: '10px',
    color: '#111827'
  },
  searchInput: {
    width: '85%',
    height: '28px',
    borderRadius: '10px',
    border: '5px solid #ccc',
    padding: '4px 5px',
    marginBottom: '18px',
    fontSize: '14px',
    display: 'block',
    backgroundColor: 'white',
    color: 'black',
    outline: 'none',
  },
  list: {
    maxHeight: '280px',
    overflowY: 'auto',
    borderTop: '1px solid #ddd',
    paddingTop: '8px',
    fontSize: '14px',
    color: '#111',
  },
  item: {
    padding: '8px 6px',
    borderBottom: '1px solid #eee',
    cursor: 'pointer',
    userSelect: 'none',
  },
  detailBox: {
    marginTop: '12px',
    backgroundColor: '#f3f4f6',
    borderRadius: '10px',
    padding: '12px',
    fontSize: '14px',
    color: '#222',
    boxShadow: '0 2px 10px rgba(0,0,0,0.06)'
  },
  card: {
    backgroundColor: '#e2e8f0',
    borderRadius: '10px',
    marginBottom: '12px',
    padding: '10px 14px',
    boxShadow: '0 3px 5px rgba(0,0,0,0.05)',
  }
};

export default Sidebar;
