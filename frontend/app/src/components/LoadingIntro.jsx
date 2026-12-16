
import { useEffect, useState } from 'react';

export default function LoadingIntro({ onComplete }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const duration = 1000;
    const interval = 40;
    const steps = duration / interval;
    let currentStep = 0;
    let finishTimer;

    const timer = setInterval(() => {
      currentStep += 1;

      const nextProgress = Math.min(
        (currentStep / steps) * 100,
        100
      );

      setProgress(nextProgress);

      if (nextProgress >= 100) {
        clearInterval(timer);
        finishTimer = setTimeout(onComplete, 800);
      }
    }, interval);

    return () => {
      clearInterval(timer);
      clearTimeout(finishTimer);
    };
  }, [onComplete]);

  return (
    <div className="loading-intro">

      <img
        className="loading-farm"
        src="/images/farm.jpg"
        alt="Aerial agricultural landscape"
      />

      <div className="loading-overlay" />

      <div className="loading-top">
        <span className="intro-mark">A</span>
        <span>INTELLIGENT FIBRE SOLUTIONS</span>
      </div>

      <main className="loading-content">

        <div className="fibre-globe">

          <div className="globe-halo" />

          <div className="fibre-globe">
         <div className="globe-halo" />

          <img
           src="/images/braid.png"
           alt="AgriFiber natural fibre wreath"
          className="fibre-wreath-image"
          />

         <div className="globe-brand">
           <span>Agri</span>Fiber AI
        </div>
        </div>

         

        </div>

        <p className="loading-message">
          TURNING AGRICULTURAL WASTE INTO WORTH
        </p>

        <div className="loading-track">
          <div
            className="loading-progress"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="loading-status">
          <span>PREPARING YOUR EXPERIENCE</span>
          <span>{Math.round(progress)}%</span>
        </div>

      </main>

      <div className="loading-footer">
        GROW · INNOVATE · REGENERATE
      </div>

    </div>
  );
}
