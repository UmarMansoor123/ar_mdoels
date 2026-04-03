import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Camera } from 'lucide-react';
import './Home.css';

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="home-container animate-fade-in">
      <div className="glass-panel hero-panel">
        <div className="icon-container">
          <div className="icon-glow"></div>
          <Sparkles className="hero-icon" />
        </div>
        
        <h1 className="hero-title">
          AR Beauty <span className="text-gradient">Saloon</span>
        </h1>
        
        <p className="hero-subtitle">
          Experience our virtual try-on studio. Find your perfect look instantly with AI-powered face tracking.
        </p>

        <button 
          onClick={() => navigate('/studio')}
          className="btn-primary hero-btn"
        >
          <Camera className="btn-icon" />
          Enter AR Studio
        </button>
      </div>
    </div>
  );
}
