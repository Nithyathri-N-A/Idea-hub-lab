import { useRef, useState } from 'react';
import ilhLogo from '../assets/ilh_logo.png';
import '../styles/components/InteractiveLogo.css';

function InteractiveLogo({ size = 'lg' }) {
  const stageRef = useRef(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e) => {
    const el = stageRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;

    setTilt({
      rotateY: nx * 32,
      rotateX: -ny * 32,
    });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <div className={`ilogo-wrapper ilogo-wrapper--${size}`}>
      <div
        ref={stageRef}
        className={`ilogo-stage${isHovered ? ' ilogo-stage--hovered' : ''}`}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <div className="ilogo-zoom-layer">
          <img
            src={ilhLogo}
            alt="Idea Lab Hub Logo"
            className="ilogo-img"
            draggable={false}
            style={
              isHovered
                ? {
                    transform: `perspective(850px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
                  }
                : undefined
            }
          />
        </div>
      </div>
    </div>
  );
}

export default InteractiveLogo;
