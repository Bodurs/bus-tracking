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
    }
  }, [active]);

  const handleClick = (item) => {
    setActive(item.id);
    setSearchTerm('');
    setSelectedDurak(null);
    if (item.layer) {
      setActiveLayer(item.layer);
    } else if (item.id === 'theme') {
      alert('Gece modu geliyor 🌙');
    } else if (item.id === 'announcements') {
      alert('Duyurular sayfası şu an pasif');
    }
  };

  const filteredDuraklar = duraklar.filter((d) =>
    d.DURAK_ADI.toLowerCase().includes(searchTerm.toLowerCase())
  );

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

      {activeLayer === 'stops' && (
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
                    <h4 style={{ margin: '8px 0 4px', fontWeight: 'bold' }}>
                      {selectedDurak.DURAK_ADI} ({selectedDurak.DURAK_ID})
                    </h4>
                    <div><strong>Geçen Hatlar:</strong></div>
                    <div style={{ fontSize: '14px', marginTop: '4px' }}>
                      {selectedDurak.DURAKTAN_GECEN_HATLAR || 'Bilgi yok'}
                    </div>
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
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
  icon: {
    fontSize: '18px',
  },
  floatingPanel: {
    position: 'absolute',
    top: '80px',
    left: '100px',
    width: '300px',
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
    gap: '8px'
  },
  item: {
    backgroundColor: '#9b9fa5ff',
    padding: '8px',
    borderRadius: '10px',
    fontSize: '14px',
    cursor: 'pointer',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  detailBox: {
    marginTop: '4px',
    padding: '12px',
    backgroundColor: '#9b9fa5ff',
    borderRadius: '10px',
    fontFamily: 'Segoe UI',
    fontSize: '14px',
  }
};

export default Sidebar;
