
import { useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LoadingIntro from './components/LoadingIntro';

import Home from './pages/Home';
import Explore from './pages/Explore';
import Analysis from './pages/Analysis';
import Recommendations from './pages/Recommendations';
import SourceFinder from './pages/SourceFinder';
import About from './pages/About';
import Marketplace from './pages/Marketplace';
import Login from './pages/Login';

function ComingSoon({ title }) {
  return (
    <main className="container coming-soon">
      <span className="section-label">AgriFiber AI</span>
      <h1 className="section-heading">{title}</h1>
      <p className="section-description">
        This module is currently being developed.
        It will be connected to the AgriFiber AI platform.
      </p>
      <a href="/" className="primary-btn">
        Return Home
      </a>
    </main>
  );
}

function App() {
  const [showIntro, setShowIntro] = useState(true);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  return (
    <BrowserRouter>
      {showIntro && (
        <LoadingIntro onComplete={handleIntroComplete} />
      )}

      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/analysis" element={<Analysis />} />
        <Route path="/recommendations" element={<Recommendations />} />
        <Route path="/about" element={<About />} />
        <Route path="/sources" element={<SourceFinder />} />
        <Route path="/login" element={<Login />} />
        <Route path="/marketplace" element={<Marketplace />} />
      </Routes>

      <Footer />
    </BrowserRouter>
  );
}

export default App;
