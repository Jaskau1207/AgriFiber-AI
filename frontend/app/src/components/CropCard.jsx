
import { ArrowUpRight, Leaf } from 'lucide-react';

export default function CropCard({ crop, onSelect }) {
  return (
    <button
      type="button"
      className="crop-card"
      onClick={() => onSelect(crop)}
    >
      <div className="crop-image-wrap">
        <img
          src={crop.image}
          alt={crop.name}
          className="crop-image"
          loading="lazy"
        />

        <span className="crop-number">{crop.number}</span>

        <span className="crop-icon">
          <Leaf size={16} />
        </span>
      </div>

      <div className="crop-content">
        <div>
          <span className="crop-category">{crop.category}</span>
          <h3>{crop.name}</h3>
          <p>{crop.description}</p>
        </div>

        <span className="crop-arrow">
          <ArrowUpRight size={19} />
        </span>
      </div>
    </button>
  );
}
