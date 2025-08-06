import React, { useState, useEffect, useRef } from 'react';
import {
  FaHome,
  FaMapMarkedAlt,
  FaBusAlt,
  FaRoute,
  FaMoon,
  FaClock
} from 'react-icons/fa';
import { MdNotificationsActive, MdSwapHoriz, MdRefresh } from 'react-icons/md';

const Sidebar = ({ setActiveLayer, activeLayer }) => {
  const [active, setActive] = useState('home');
  const [searchTerm, setSearchTerm] = useState('');
  const [duraklar, setDuraklar] = useState([]);
  const [selectedDurak, setSelectedDurak] = useState(null);
  const [hatlar, setHatlar] = useState([]);
  const [selectedBusLine, setSelectedBusLine] = useState(null);
  const [direction, setDirection] = useState(0);
  const [duyurular, setDuyurular] = useState([]);
  const panelRef = useRef(null);
  const [selectedRoutePoints, setSelectedRoutePoints] = useState([]);
  const [isMobile, setIsMobile] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  // Yeni state'ler - Otobüs takip için
  const [busArrivals, setBusArrivals] = useState([]);
  const [selectedStopForTracking, setSelectedStopForTracking] = useState(null);
  const [busTrackingLoading, setBusTrackingLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const [startAddress, setStartAddress] = useState('');
  const [endAddress, setEndAddress] = useState('');
  const [routeResult, setRouteResult] = useState(null);
  const [routeMessage, setRouteMessage] = useState(null);

  // Ekran boyutu kontrolü
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const menuItems = [
    { id: 'home', icon: <FaHome />, title: 'Anasayfa', layer: 'home' },
    { id: 'bus', icon: <FaBusAlt />, title: 'Otobüsler', layer: 'buses' },
    { id: 'map', icon: <FaMapMarkedAlt />, title: 'Duraklar', layer: 'stops' },
    { id: 'route', icon: <FaRoute />, title: 'Güzergahlar', layer: 'routes' },
    { id: 'realtime', icon: <FaClock />, title: 'Canlı Takip', layer: 'realtime' }, // YENİ
    { id: 'announcements', icon: <MdNotificationsActive />, title: 'Duyurular', layer: null }
  ];

  useEffect(() => {
    const item = menuItems.find(i => i.id === active);
    if (item) {
      document.title = item.title + ' - Otobüs Takip';
      const favicon = document.querySelector("link[rel~='icon']");
      if (favicon) {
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
    setBusArrivals([]);
    setSelectedStopForTracking(null);
    setAutoRefresh(false);

    if (active === 'map' || active === 'realtime') {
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
    } else if (active === 'bus') {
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

  // Otobüs geliş bilgilerini yükle
  const loadBusArrivals = async (stopId) => {
    if (!stopId) return;

    setBusTrackingLoading(true);
    try {
      const response = await fetch(`http://localhost:3001/api/durak-otobusler/${stopId}`);
      const data = await response.json();
      
      if (data.error) {
        console.error('API Error:', data.error);
        setBusArrivals([]);
      } else {
        setBusArrivals(data.otobusler || []);
        setLastUpdate(new Date());
      }
    } catch (error) {
      console.error('Otobüs bilgileri yüklenirken hata:', error);
      setBusArrivals([]);
    }
    setBusTrackingLoading(false);
  };

  // Otomatik yenileme
  useEffect(() => {
    let interval;
    if (autoRefresh && selectedStopForTracking && active === 'realtime') {
      interval = setInterval(() => {
        loadBusArrivals(selectedStopForTracking.stop_id);
      }, 30000); // 30 saniye
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh, selectedStopForTracking, active]);

  // Zaman formatlama
  const formatTime = (minutes) => {
    if (minutes < 1) return 'Geliyor';
    if (minutes === 1) return '1 dk';
    return `${minutes} dk`;
  };

  const getTimeColor = (minutes) => {
    if (minutes < 2) return '#ef4444'; // kırmızı
    if (minutes < 5) return '#f97316'; // turuncu  
    if (minutes < 10) return '#eab308'; // sarı
    return '#22c55e'; // yeşil
  };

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
    setSelectedDurak({
      ...durak,
      routes_passing: durak.route_numbers?.join(', ') || 'Bilgi yok'
    });

    window.dispatchEvent(new CustomEvent('zoomToDurak', {
      detail: {
        lat: durak.stop_lat,
        lon: durak.stop_lon,
        durakAdi: durak.stop_name,
        durakId: durak.stop_id,
        hatlar: durak.route_numbers?.join(', ') || 'Yok'
      }
    }));
  };

 
  const handleStopSelectForTracking = (durak) => {
    setSelectedStopForTracking(durak);
    loadBusArrivals(durak.stop_id);
    setAutoRefresh(true);

    
    window.dispatchEvent(new CustomEvent('zoomToDurak', {
      detail: {
        lat: durak.stop_lat,
        lon: durak.stop_lon,
        durakAdi: durak.stop_name,
        durakId: durak.stop_id,
        hatlar: durak.route_numbers?.join(', ') || 'Yok'
      }
    }));
  };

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

  const getMenuStyles = () => {
    if (isMobile) {
      return {
        ...styles.menu,
        position: 'fixed',
        bottom: '0',
        left: '0',
        right: '0',
        top: 'auto',
        width: '100%',
        height: '70px',
        flexDirection: 'row',
        borderRadius: '0',
        justifyContent: 'space-around',
        padding: '10px 20px',
        zIndex: 2000
      };
    }
    return styles.menu;
  };

  const getPanelStyles = () => {
    if (isMobile) {
      return {
        ...styles.floatingPanel,
        position: 'fixed',
        bottom: '70px',
        left: '0',
        right: '0',
        top: 'auto',
        width: '100%',
        height: '40vh',
        maxHeight: '40vh',
        borderRadius: '20px 20px 0 0',
        zIndex: 1999,
        margin: '0',
        boxShadow: '0 -4px 20px rgba(0,0,0,0.15)',
        transform: 'none'
      };
    }
    return styles.floatingPanel;
  };

  const shouldShowPanel = () => {
    if (isMobile) {
      return active !== 'home';
    }
    return active !== 'home';
  };

  return (
    <>
      {/* Menu */}
      <div style={getMenuStyles()}>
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

     
      {shouldShowPanel() && (
        <div ref={panelRef} style={getPanelStyles()}>

         
          {active === 'realtime' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'between', marginBottom: '10px' }}>
                <h3 style={styles.title}>🚌 Otobüs Takip</h3>
                {selectedStopForTracking && (
                  <button
                    onClick={() => loadBusArrivals(selectedStopForTracking.stop_id)}
                    disabled={busTrackingLoading}
                    style={{
                      padding: '4px 8px',
                      backgroundColor: busTrackingLoading ? '#9ca3af' : '#3b82f6',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: busTrackingLoading ? 'not-allowed' : 'pointer',
                      fontSize: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <MdRefresh className={busTrackingLoading ? 'animate-spin' : ''} />
                    Yenile
                  </button>
                )}
              </div>

              {!selectedStopForTracking ? (
                <>
                  <input
                    type="text"
                    placeholder="Durak adı giriniz..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={styles.searchInput}
                  />
                  <div style={styles.list}>
                    {uniqueDuraklar.slice(0, 20).map((durak, idx) => (
                      <div
                        key={idx}
                        style={{...styles.item, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px'}}
                        onClick={() => handleStopSelectForTracking(durak)}
                      >
                        <FaClock style={{color: '#3b82f6'}} />
                        <div style={{flex: 1}}>
                          <div style={{fontWeight: 'bold'}}>{durak.stop_name}</div>
                          <div style={{fontSize: '12px', color: '#6b7280'}}>ID: {durak.stop_id}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div style={{...styles.detailBox, marginBottom: '10px'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                      <div>
                        <div style={{fontWeight: 'bold', fontSize: '14px'}}>{selectedStopForTracking.stop_name}</div>
                        <div style={{fontSize: '12px', color: '#6b7280'}}>ID: {selectedStopForTracking.stop_id}</div>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedStopForTracking(null);
                          setBusArrivals([]);
                          setAutoRefresh(false);
                        }}
                        style={{
                          padding: '4px 8px',
                          backgroundColor: '#ef4444',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          fontSize: '12px',
                          cursor: 'pointer'
                        }}
                      >
                        Değiştir
                      </button>
                    </div>
                    <div style={{display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px'}}>
                      <label style={{fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px'}}>
                        <input
                          type="checkbox"
                          checked={autoRefresh}
                          onChange={(e) => setAutoRefresh(e.target.checked)}
                        />
                        Otomatik yenile (30s)
                      </label>
                      {lastUpdate && (
                        <span style={{fontSize: '11px', color: '#6b7280'}}>
                          Son: {lastUpdate.toLocaleTimeString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {busTrackingLoading ? (
                    <div style={{textAlign: 'center', padding: '20px', color: '#6b7280'}}>
                      Yükleniyor...
                    </div>
                  ) : busArrivals.length === 0 ? (
                    <div style={{textAlign: 'center', padding: '20px', color: '#6b7280'}}>
                      Bu durağa yakın zamanda otobüs gelmiyor
                    </div>
                  ) : (
                    <div style={{maxHeight: '300px', overflowY: 'auto'}}>
                      {busArrivals.map((bus, index) => (
                        <div key={index} style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px',
                          backgroundColor: '#f9fafb',
                          borderRadius: '6px',
                          marginBottom: '4px',
                          border: '1px solid #e5e7eb'
                        }}>
                          <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                            <div style={{
                              backgroundColor: '#ef4444',
                              color: 'white',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontWeight: 'bold',
                              fontSize: '12px',
                              minWidth: '32px',
                              textAlign: 'center'
                            }}>
                              {bus.hat_no}
                            </div>
                            <div>
                              <div style={{fontWeight: 'bold', fontSize: '13px'}}>{bus.son_durak}</div>
                              <div style={{fontSize: '11px', color: '#6b7280'}}>{bus.hat_adi}</div>
                            </div>
                          </div>
                          <div style={{
                            backgroundColor: getTimeColor(bus.kalan_dakika) + '20',
                            color: getTimeColor(bus.kalan_dakika),
                            padding: '4px 8px',
                            borderRadius: '12px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            border: `1px solid ${getTimeColor(bus.kalan_dakika)}40`
                          }}>
                            {formatTime(bus.kalan_dakika)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}

       
          {active === 'map' && (
            <>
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
                  <div>{selectedDurak.route_numbers?.join(', ') || 'Bilgi yok'}</div>
                </div>
              )}
            </>
          )}

          
          {active === 'bus' && (
            <>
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
            </>
          )}

      
          {active === 'route' && (
            <>
              <h3 style={styles.title}>Rota Hesapla</h3>
              <div style={{ marginBottom: '8px' }}>
                <label style={{ color: 'black', fontWeight: 'bold' }}>Başlangıç Adresi: </label>
                <input
                  type="text"
                  value={startAddress}
                  onChange={e => setStartAddress(e.target.value)}
                  style={{
                    width: isMobile ? '100%' : '280px',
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
                  style={{
                    width: isMobile ? '100%' : '280px',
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
            </>
          )}

  
          {active === 'announcements' && (
            <>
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
            </>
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