import React, { useState, useEffect, useRef } from 'react';
import {
  FaHome,
  FaMapMarkedAlt,
  FaBusAlt,
  FaRoute,
  FaMoon
} from 'react-icons/fa';
import { MdNotificationsActive } from 'react-icons/md';

const Sidebar = ({ setActiveLayer, activeLayer }) => {
  const [active, setActive] = useState('home');
  const [searchTerm, setSearchTerm] = useState('');
  const [duraklar, setDuraklar] = useState([]);
  const [selectedDurak, setSelectedDurak] = useState(null);
  const [hatlar, setHatlar] = useState([]);
  const [selectedBusLine, setSelectedBusLine] = useState(null);
  const [direction, setDirection] = useState('1');
  const [duyurular, setDuyurular] = useState([]);
  const panelRef = useRef(null);

  const menuItems = [
    { id: 'home', icon: <FaHome />, title: 'Anasayfa', layer: 'home' },
    { id: 'bus', icon: <FaBusAlt />, title: 'Otobüsler', layer: 'buses' },
    { id: 'map', icon: <FaMapMarkedAlt />, title: 'Duraklar', layer: 'stops' },
    { id: 'route', icon: <FaRoute />, title: 'Güzergahlar', layer: 'routes' },
    { id: 'announcements', icon: <MdNotificationsActive />, title: 'Duyurular', layer: null },
    { id: 'theme', icon: <FaMoon />, title: 'Gece Modu', layer: null }
  ];

  useEffect(() => {
    if (active === 'map') {
      fetch('http://localhost:3001/api/uzak-duraklar')
        .then(res => res.json())
        .then(data => setDuraklar(data));
    } else if (active === 'bus') {
      fetch("http://localhost:3001/api/hatlar")
        .then(res => res.json())
        .then(data => setHatlar(data));
    } else if (active === 'announcements') {
      fetch("http://localhost:3001/api/duyurular")
        .then(res => res.json())
        .then(data => setDuyurular(data));
    }
  }, [active]);

  const handleClick = (item) => {
    setActive(item.id);
    setSearchTerm('');
    setSelectedDurak(null);
    setSelectedBusLine(null);
    if (item.layer) {
      setActiveLayer(item.layer);
    } else if (item.id === 'theme') {
      alert('Gece modu geliyor 🌙');
    }
  };

  const filteredDuraklar = duraklar.filter((d) =>
    d.DURAK_ADI.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredHatlar = hatlar.filter((h) =>
    h.HAT_NO.toString().includes(searchTerm)
  );

  function haversineDistance(lat1, lon1, lat2, lon2) {
    const toRad = (x) => (x * Math.PI) / 180;
    const R = 6371e3;
    const φ1 = toRad(lat1);
    const φ2 = toRad(lat2);
    const Δφ = toRad(lat2 - lat1);
    const Δλ = toRad(lon2 - lon1);
    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) *
      Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  function matchStopsToRoute(routeCoords, duraklar, hatNo, maxDistance = 50) {
    const matched = [];

    for (const durak of duraklar) {
      const lat = parseFloat(durak.ENLEM);
      const lon = parseFloat(durak.BOYLAM);
      const hatlar = durak.DURAKTAN_GECEN_HATLAR;

      if (!hatlar || !hatlar.includes(hatNo)) continue;

      for (const coord of routeCoords) {
        const distance = haversineDistance(lat, lon, coord.enlem, coord.boylam);
        if (distance <= maxDistance) {
          matched.push(durak);
          break;
        }
      }
    }

    return matched;
  }

  const fetchGuzergah = (hatNo) => {
    setDirection('1');
    fetch(`http://localhost:3001/api/hat-detay/${hatNo}`)
      .then(res => res.json())
      .then(data => {
        const gidisKoordinatlari = data.guzergah
          .filter(d => d.yon === '1' || d.yon === 1)
          .map(d => ({ enlem: parseFloat(d.enlem), boylam: parseFloat(d.boylam) }));

        const matchedStops = matchStopsToRoute(gidisKoordinatlari, duraklar, hatNo);

        setSelectedBusLine({
          hatNo: data.hat_no,
          duraklar: matchedStops,
          saatler: data.saatler
        });

        const event = new CustomEvent("drawRoute", {
          detail: { hatNo: data.hat_no, coordinates: data.guzergah }
        });
        window.dispatchEvent(event);
      });
  };

  const switchDirection = () => {
    setDirection(prev => {
      const next = prev === '1' ? '2' : '1';
      if (selectedBusLine) {
        fetch(`http://localhost:3001/api/hat-detay/${selectedBusLine.hatNo}`)
          .then(res => res.json())
          .then(data => {
            const filteredCoords = data.guzergah
              .filter(d => d.yon === next || d.yon === parseInt(next))
              .map(d => ({ enlem: parseFloat(d.enlem), boylam: parseFloat(d.boylam) }));

            const matched = matchStopsToRoute(filteredCoords, duraklar, selectedBusLine.hatNo);

            setSelectedBusLine(prevLine => ({
              ...prevLine,
              duraklar: matched
            }));

            const event = new CustomEvent("drawRoute", {
              detail: { hatNo: selectedBusLine.hatNo, coordinates: data.guzergah }
            });
            window.dispatchEvent(event);
          });
      }
      return next;
    });
  };

  return (
    <>
      <div style={styles.menu}>
        {menuItems.map((item) => (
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
          <h3 style={styles.title}>Durak Ara</h3>
          <input
            type="text"
            placeholder="Durak adı gir..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSelectedDurak(null);
            }}
            style={styles.searchInput}
          />
          <div style={styles.list}>
            {filteredDuraklar.map((durak, idx) => (
              <React.Fragment key={idx}>
                <div
                  style={styles.item}
                  onClick={() => {
                    setSelectedDurak(durak);
                    const event = new CustomEvent('zoomToDurak', {
                      detail: {
                        enlem: parseFloat(durak.ENLEM),
                        boylam: parseFloat(durak.BOYLAM),
                        durakAdi: durak.DURAK_ADI,
                        durakId: durak.DURAK_ID
                      }
                    });
                    window.dispatchEvent(event);
                  }}
                >
                  📍 {durak.DURAK_ADI} ({durak.DURAK_ID})
                </div>

                {selectedDurak && selectedDurak.DURAK_ID === durak.DURAK_ID && (
                  <div style={styles.detailBox}>
                    <h4>{selectedDurak.DURAK_ADI} ({selectedDurak.DURAK_ID})</h4>
                    <div><strong>Geçen Hatlar:</strong></div>
                    <div>{selectedDurak.DURAKTAN_GECEN_HATLAR || 'Bilgi yok'}</div>
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {active === 'bus' && (
        <div style={styles.floatingPanel}>
          <h3 style={styles.title}>Otobüs Hattı Ara</h3>
          <input
            type="text"
            placeholder="Hat no gir (örn: 23)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={styles.searchInput}
          />
          <div style={styles.list}>
            {filteredHatlar.map((hat, idx) => (
              <div
                key={idx}
                style={styles.item}
                onClick={() => fetchGuzergah(hat.HAT_NO)}
              >
                🚌 Hat {hat.HAT_NO} - {hat.HAT_ADI}
              </div>
            ))}

            {selectedBusLine && (
              <div style={styles.detailBox}>
                <h4>Hat {selectedBusLine.hatNo} Güzergahı</h4>
                <button onClick={switchDirection} style={{ marginBottom: '8px', padding: '4px 8px', backgroundColor: '#111', color: 'white', borderRadius: '6px' }}>
                  Gidiş/Dönüş Değiştir (Şu an: {direction === '1' ? 'Gidiş' : 'Dönüş'})
                </button>
                <div style={{ maxHeight: '160px', overflowY: 'auto', marginBottom: '8px' }}>
                  {selectedBusLine.duraklar.map((durak, idx) => (
                    <div key={idx}>
                      {idx + 1}. Durak: {durak.DURAK_ADI} ({durak.DURAK_ID})
                    </div>
                  ))}
                </div>
                <h5 style={{ fontWeight: 'bold', marginBottom: '4px' }}>Kalkış Saatleri ({direction === '1' ? 'Gidiş' : 'Dönüş'})</h5>
                <div style={{ fontSize: '13px', lineHeight: '1.4', maxHeight: '100px', overflowY: 'auto' }}>
                  {(direction === '1' ? selectedBusLine.saatler.gidis : selectedBusLine.saatler.donus).map((saat, idx) => (
                    <span key={idx}>{saat} • </span>
                  ))}
                </div>
              </div>
            )}
          </div>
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
                    🚌 Hat {d.HAT_NO}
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
    top: 0,
    left: 0,
    height: '100vh',
    width: '60px',
    backgroundColor: '#1f2937',
    paddingTop: '20px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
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
    width: '100%',
    height: '32px',
    borderRadius: '6px',
    border: '1px solid #ccc',
    padding: '6px 10px',
    marginBottom: '12px',
    fontSize: '14px'
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  item: {
    backgroundColor: '#9b9fa5ff',
    padding: '10px',
    borderRadius: '10px',
    fontSize: '14px',
    cursor: 'default',
    overflow: 'hidden',
    whiteSpace: 'normal'
  },
  detailBox: {
    marginTop: '4px',
    padding: '12px',
    backgroundColor: '#9b9fa5ff',
    borderRadius: '10px',
    fontFamily: 'Segoe UI',
    fontSize: '14px'
  },
  card: {
    backgroundColor: '#f3f4f6',
    borderLeft: '4px solid #3b82f6',
    padding: '12px',
    borderRadius: '10px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
    transition: 'all 0.2s ease-in-out'
  }
};

export default Sidebar;
