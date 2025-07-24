// src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MapPage from './pages/MapPage';
import StopsPage from './pages/stopsPage';
import RoutesPage from './pages/RoutesPage';


function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/map" />} /> {/* otomatik yönlendirme */}
        <Route path="/map" element={<MapPage />} />
        <Route path="/stops" element={<StopsPage />} />
        <Route path="/routes" element={<RoutesPage />} />
      </Routes>
    </Router>
  );
}

export default App;
