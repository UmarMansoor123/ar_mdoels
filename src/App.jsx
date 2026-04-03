import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import ARStudio from './pages/ARStudio';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/studio" element={<ARStudio />} />
    </Routes>
  );
}

export default App;
