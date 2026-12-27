// main page shaders
import { createShader } from 'shaders/js';

const bgCanvas = document.getElementById('bg-canvas');
const heroCanvas = document.getElementById('hero-shader-canvas');

const FORTUNE_URL = 'html/fortune.html'; // fortune page

const nebulaPrismHeight = 0.45;
const nebulaPrismScale = 2;

// Keep Prism, Particles, and Nebula together with shared normalized offsets
  const nebulaProps = {
    center: { x: 0.5, y: nebulaPrismHeight },
    coreColor: '#fa9e65',
    gasColor: '#7d0775',
    glow: 0.27,
    highlight: 0.3,
    highlightSoftness: 0.25,
    shape: {
      type: 'pyramid3D',
      size: 0.18,
      height: 0.26,
      rotX: {
        type: 'auto-animate',
        mode: 'ping-pong',
        outputMin: -10,
        outputMax: 10,
        speed: 0.1,
        easing: 'sine',
      },
      rotY: {
        type: 'auto-animate',
        mode: 'loop',
        outputMin: -180,
        outputMax: 180,
        speed: 0.2,
        easing: 'linear',
      },
      rotZ: 0,
    },
    scale: nebulaPrismScale,
    shapeType: 'pyramid3D',
    veilColor: '#5a61d3',
  };

  const particlesProps = {
    agitation: 0.62,
    center: { x: 0.5, y: nebulaPrismHeight+0.03 },
    colorA: '#ff0000',
    colorB: '#00ffff',
    colorSpace: 'hsv',
    mouseInfluence: -0.5,
    particleShape: 'glow',
    shape: {
      type: 'blob3D',
      radius: 0.18*(nebulaPrismScale+1),
      wobble: 0.07,
      wobbliness: 5,
      speed: 1,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
    },
    shapeType: 'blob3D',
    spread: 0.9,
    // scale: nebulaPrismScale,
  };

  const prismProps = {
    beamWidth: 0.008,
    endFalloff: 0.95,
    position: { x: 0, y: nebulaPrismHeight+0.07 },
    saturation: 1,
    softness: 0.03,
    speed: 0.03,
    splitPosition: { x: 0.49, y: 0.48 },
    spread: 0.35,
    startFalloff: 0,
    scale: nebulaPrismScale,
  };

  const HIT_RADIUS_X = 0.16;
  const HIT_RADIUS_Y = 0.28;

  function isOverHeroNebula(clientX, clientY) {
    if (!heroCanvas) return false;
    const rect = heroCanvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;

    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;

    const dx = (nx - nebulaProps.center.x) / HIT_RADIUS_X;
    const dy = (ny - nebulaProps.center.y) / HIT_RADIUS_Y;

    return dx * dx + dy * dy <= 1;
  }

  heroCanvas?.addEventListener('pointermove', (event) => {
    heroCanvas.style.cursor = isOverHeroNebula(event.clientX, event.clientY)
      ? 'pointer'
      : 'default';
  });

  heroCanvas?.addEventListener('click', (event) => {
    if (event.button !== 0) return;
    if (isOverHeroNebula(event.clientX, event.clientY)) {
      window.location.href = FORTUNE_URL;
    }
  });

  if (navigator.gpu) {
    const jobs = [];

    if (bgCanvas) {
      jobs.push(
        createShader(
          bgCanvas,
          {
            components: [
              {
                type: 'MeshGradient',
                id: 'idmx0ql1bjexs82rkiy',
                props: {
                  count: 2,
                  drift: 1,
                  seed: 47,
                  speed: 10,
                  stops: [
                    { color: '#700202', position: 0.1517 },
                    { color: '#401778', position: 0.5488 },
                    { color: '#0b0045', position: 1 },
                  ],
                  swirl: 0.04,
                  variation: 0.42,
                  visible: true,
                },
              },
              {
                type: 'CursorRipples',
                id: 'idmx0ql1bjlw4gjf43r',
                props: {
                    chromaticSplit: 3,
                    edges: 'transparent',
                    intensity: 2.2,
                },
              },
            ],
          },
          { toneMapping: 'aces' }
        )
      );
    }

    if (heroCanvas) {
      jobs.push(
        createShader(
          heroCanvas,
          {
            components: [
              { type: 'Prism', id: 'idmx0vu9fgweugnluvj', props: prismProps },
              { type: 'Particles', id: 'idmx0wovvtgrwxul3ft', props: particlesProps },
              { type: 'Nebula', id: 'idmx0td0lf1hvssh50b', props: nebulaProps },
            ],
          },
          { toneMapping: 'aces' }
        )
      );
    }

    await Promise.all(jobs);
  }