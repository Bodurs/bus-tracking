import React, { useState } from 'react';
import { FaBus, FaMapMarkedAlt, FaInfoCircle, FaListUl, FaBars } from 'react-icons/fa';

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);

  const sidebarStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    height: '100vh',
    width: isOpen ? '200px' : '60px',
    backgroundColor: '#1f2937',
    color: 'white',
    overflowX: 'hidden',
    transition: 'width 0.3s ease',
    paddingTop: '20px',
    zIndex: 1000,
  };

  const iconContainer = {
    display: 'flex',
    alignItems: 'center',
    gap: isOpen ? '10px' : '0px',
    padding: '10px 20px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  };

  return (
    <div style={sidebarStyle}>
      <div
        style={iconContainer}
        onClick={() => setIsOpen(!isOpen)}
      >
        <FaBars />
        {isOpen && <span>Menü</span>}
      </div>

      <div style={iconContainer}>
        <FaBus />
        {isOpen && <span>Otobüs Takip</span>}
      </div>

      <div style={iconContainer}>
        <FaListUl />
        {isOpen && <span>Otobüsler</span>}
      </div>

      <div style={iconContainer}>
        <FaMapMarkedAlt />
        {isOpen && <span>Duraklar</span>}
      </div>

      <div style={iconContainer}>
        <FaInfoCircle />
        {isOpen && <span>Hakkında</span>}
      </div>
    </div>
  );
}
