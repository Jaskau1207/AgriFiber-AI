
import { ArrowUpRight, Leaf } from 'lucide-react';

export default function HeroScene() {
  return (
    <div className="hero-scene">

      {/* Cinematic farmland image */}
      <div className="hero-landscape">
        <img
          src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1800&q=90"
          alt="Aerial view of green agricultural fields"
        />
        <div className="landscape-overlay" />
      </div>

      {/* Editorial labels */}
      <div className="scene-top-label">
        <span className="scene-label-dot" />
        AGRICULTURE · MATERIAL SCIENCE · INNOVATION
      </div>

      {/* Floating fibre-inspired sculpture */}
      <div className="fibre-art" aria-hidden="true">
        <div className="fibre-orbit orbit-one" />
        <div className="fibre-orbit orbit-two" />
        <div className="fibre-orbit orbit-three" />

        <div className="fibre-core">
          <div className="fibre-core-inner" />
        </div>

        <div className="fibre-leaf leaf-one" />
        <div className="fibre-leaf leaf-two" />
        <div className="fibre-leaf leaf-three" />
      </div>

      {/* Small editorial information cards */}
      <div className="scene-note scene-note-top">
        <Leaf size={15} />
        <span>
          <strong>Nature's resources</strong>
          <small>Reimagined through science</small>
        </span>
      </div>

      <div className="scene-note scene-note-bottom">
        <span className="scene-note-number">01</span>
        <span>
          <strong>From residue to resource</strong>
          <small>Discover the potential within</small>
        </span>
        <ArrowUpRight size={17} />
      </div>

      <div className="scene-caption">
        <span>FIG. 01</span>
        <span>THE CIRCULAR MATERIAL STORY</span>
      </div>

    </div>
  );
}
