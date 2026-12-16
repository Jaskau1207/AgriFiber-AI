
import {
  ArrowRight,
  ArrowUpRight,
  Leaf,
  Sprout,
  Recycle,
  FlaskConical
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';


const crops = [
  {
    number: '01',
    name: 'Rice Straw',
    category: 'CEREAL RESIDUE',
    description: 'Explore the fibre potential of post-harvest rice straw.',
    image: 'rice.jpg'
  },
  {
    number: '02',
    name: 'Wheat Straw',
    category: 'CEREAL RESIDUE',
    description: 'Discover renewable material possibilities in wheat straw.',
    image: 'wheat.jpg'
  },
  {
    number: '03',
    name: 'Maize Stover',
    crop: 'Maize',
    plantPart: 'Stover',
    category: 'CEREAL RESIDUE',
    description: 'Investigate the fibre potential of post-harvest maize stover.',
    image: 'corn.png'
  },
  {
    number: '04',
    name: 'Maize Cobs',
    crop: 'Maize',
    plantPart: 'Cobs',
    category: 'CEREAL RESIDUE',
    description: 'Explore the fibrous outer and structural parts of harvested maize cobs.',
    image: 'corn.png'
  }
];

const features = [
  {
    icon: FlaskConical,
    title: 'Material Intelligence',
    description: 'Explore physicochemical properties that influence fibre suitability.'
  },
  {
    icon: Sprout,
    title: 'Residue Exploration',
    description: 'Investigate different agricultural residues and their potential.'
  },
  {
    icon: Recycle,
    title: 'Circular Thinking',
    description: 'Explore agricultural by-products as renewable material resources.'
  }
];

export default function Home() {
  const navigate = useNavigate();

  const handleCropSelect = (crop) => {
  const mapping = {
    'Rice Straw': ['Rice', 'Straw'],
    'Wheat Straw': ['Wheat', 'Straw'],
    'Maize Stover': ['Maize', 'Stover'],
    'Maize Cobs': ['Maize', 'Cobs']
  };
  const [selectedCrop, plantPart] = mapping[crop.name] || [crop.name, ''];
  navigate('/explore', { state: { selectedCrop, plantPart, selectedMaterial: `${selectedCrop} — ${plantPart}` } });
};
  return (
    <main>

      {/* HERO */}
       
      {/* HERO — AERIAL FARM / INTELLIGENCE INTERFACE */}
      <section className="hero-farm" id="home">
        <div className="farm-background" />
        <div className="farm-overlay" />

        {/* Main hero content */}
        <div className="farm-hero-content">
          <div className="farm-eyebrow">
            <span className="live-dot" />
            AGRICULTURAL INTELLIGENCE SYSTEM
            <span className="farm-eyebrow-number">NO. 001</span>
          </div>

          <h1>
            From waste
            <br />
            to <span>worth.</span>
          </h1>

          <p className="farm-hero-description">
            Turning agricultural residues into the next
            generation of sustainable materials through
            material science and intelligent analysis.
          </p>

          <div className="farm-hero-actions">
            <a href="#explore" className="farm-primary-btn">
              Explore Residues <ArrowRight size={17} />
            </a>

            <a href="/recommendations" className="farm-secondary-btn">
              Find Materials by Purpose <ArrowUpRight size={16} />
            </a>
          </div>

          <div className="farm-hero-caption">
            <span>GROW / INNOVATE / REGENERATE</span>
            <span>AGRI-FIBRE RESEARCH PLATFORM</span>
          </div>
        </div>

        
        <div className="farm-bottom-line">
          <span>FIG. 01 — AGRICULTURAL LANDSCAPE</span>
          <span>SCROLL TO EXPLORE ↓</span>
        </div>
      </section>

      {/* EXPLORE AGRICULTURAL RESIDUES */}
      <section className="section explore-section" id="explore">
        <div className="container">
          <div className="section-top">
            <div>
              <span className="section-label">EXPLORE THE MATERIAL NETWORK</span>
              <h2 className="section-heading">
                Agricultural residues,
                <br />
                <span className="heading-accent">reimagined as resources.</span>
              </h2>
            </div>
            <p className="section-description">
              Select a residue to explore its fibre potential and material
              characteristics.
            </p>
          </div>

          <div className="crop-grid">
            {crops.map((crop) => (
              <button
                type="button"
                className="crop-card"
                key={crop.number}
                onClick={() => handleCropSelect(crop)}
              >
                <div className="crop-image-wrap">
                  <img
                    className="crop-image"
                    src={crop.image.startsWith('http') ? crop.image : `/images/${crop.image}`}
                    alt={crop.name}
                    loading="lazy"
                  />
                  <span className="crop-number">{crop.number}</span>
                  <span className="crop-icon"><Leaf size={18} /></span>
                </div>
                <div className="crop-content">
                  <div>
                    <span className="crop-category">{crop.category}</span>
                    <h3>{crop.name}</h3>
                    <p>{crop.description}</p>
                  </div>
                  <span className="crop-arrow"><ArrowUpRight size={17} /></span>
                </div>
              </button>
            ))}
          </div>

          <div className="explore-bottom">
            <span>04 DATASET MATERIAL TYPES / INITIAL MATERIAL NETWORK</span>
            <a href="/explore">VIEW ALL RESIDUES <ArrowRight size={15} /></a>
          </div>
        </div>
      </section>


      {/* APPROACH */}
      <section className="section approach-section" id="technology">
        <div className="container">

          <div className="approach-heading">
            <span className="section-label">
              THE AGRIFIBER APPROACH
            </span>

            <h2 className="section-heading">
              Where material science
              <br/>
              <span className="heading-accent">
                meets intelligent analysis.
              </span>
            </h2>

            <p className="section-description">
              A unified platform to explore material properties
              and support informed decisions about agricultural
              residue utilisation.
            </p>
          </div>

          <div className="feature-grid">
            {features.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <article className="feature-card" key={feature.title}>
                  <span className="feature-number">
                    0{index + 1}
                  </span>

                  <div className="feature-icon">
                    <Icon size={24}/>
                  </div>

                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                  <span className="feature-line"></span>
                </article>
              );
            })}
          </div>

        </div>
      </section>


      {/* STATS */}
      <section className="stats-section" id="about">
        <div className="container stats-inner">

          <div className="stats-intro">
            <span className="section-label">OUR PROJECT SCOPE</span>
            <h2>
              Understanding resources.
              <br/>
              Inspiring possibilities.
            </h2>
          </div>

          <div className="stat-item">
            <strong>04</strong>
            <span>Initial residue types</span>
          </div>

          <div className="stat-item">
            <strong>04</strong>
            <span>Core material properties</span>
          </div>

          <div className="stat-item">
            <strong>01</strong>
            <span>Unified analysis platform</span>
          </div>

        </div>
      </section>


      {/* CTA */}
      <section className="section final-cta">
        <div className="container">

          <div className="cta-card">
            <div className="cta-decoration"></div>

            <span className="cta-label">
              THE FUTURE IS CIRCULAR
            </span>

            <h2>
              Discover the value
              <br/>
              hidden in every fibre.
            </h2>

            <p>
              Begin exploring agricultural residues and
              their potential as sustainable material resources.
            </p>

            <button
              className="cta-button"
              onClick={() => navigate('/recommendations')}
            >
              Find Materials by Purpose <ArrowUpRight size={17}/>
            </button>

          </div>

        </div>
      </section>

    </main>
  );
}
