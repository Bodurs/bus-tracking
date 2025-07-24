import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaHome,
  FaMapMarkedAlt,
  FaBusAlt,
  FaRoute,
  FaMoon
} from 'react-icons/fa';
import { MdNotificationsActive } from 'react-icons/md';

const Sidebar = () => {
  const [active, setActive] = useState('home');
  const navigate = useNavigate();

  const menuItems = [
    { id: 'home', icon: <FaHome />, title: 'Anasayfa', path: '/' },
    { id: 'bus', icon: <FaBusAlt />, title: 'Otobüsler', path: '/buses' },
    { id: 'map', icon: <FaMapMarkedAlt />, title: 'Duraklar', path: '/stops' }, // 3. buton burası
    { id: 'route', icon: <FaRoute />, title: 'Güzergahlar', path: '/routes' },
    { id: 'announcements', icon: <MdNotificationsActive />, title: 'Duyurular', path: '/announcements' },
    { id: 'theme', icon: <FaMoon />, title: 'Gece Modu', path: null }
  ];

  const handleClick = (item) => {
    setActive(item.id);
    if (item.path) {
      navigate(item.path); // Sayfa yönlendirmesi
    } else if (item.id === 'theme') {
      alert('Gece modu geliyor 🌙');
    }
  };

  return (
    <div style={styles.sidebar}>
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
  );
};

const styles = {
  sidebar: {
    position: 'fixed',
    top: '20px',
    left: '20px',
    width: '60px',
    height: 'calc(100vh - 40px)',
    backgroundColor: '#1f2937',
    borderRadius: '20px',
    paddingTop: '20px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
    boxShadow: '2px 4px 12px rgba(0,0,0,0.15)',
    zIndex: 1000,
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
    transition: 'all 0.2s ease',
  },
  icon: {
    fontSize: '18px',
  },
};

export default Sidebar;
