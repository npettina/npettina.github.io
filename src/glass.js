// ---------------------------------------------------------------------
// 1. Scene, Camera & Renderer Initialization
// ---------------------------------------------------------------------
const canvas = document.getElementById('webgl-canvas');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 8);

const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;

function resizeRenderer() {
    const { clientWidth: width, clientHeight: height } = canvas.parentElement;
    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

const canvasResizeObserver = new ResizeObserver(resizeRenderer);
canvasResizeObserver.observe(canvas.parentElement);
resizeRenderer();

// ---------------------------------------------------------------------
// 2. Lighting Setup for Physical Glass Reflections
// ---------------------------------------------------------------------
const ambientLight = new THREE.AmbientLight(0x00ff00, 0.8);
scene.add(ambientLight);

// Directional Key Light (Cyan)
const keyLight = new THREE.DirectionalLight(0x00ff00, 10);
keyLight.position.set(5, 5, 5);
scene.add(keyLight);

// Directional Rim Light (Magenta)
const rimLight = new THREE.DirectionalLight(0x00ff00, 8);
rimLight.position.set(-5, -5, 3);
scene.add(rimLight);

// ---------------------------------------------------------------------
// 3. Glass Materials & Objects Group Creation
// ---------------------------------------------------------------------
const createGlassMaterial = (colorTint = 0xffffff) => {
    return new THREE.MeshPhysicalMaterial({
        color: colorTint,
        roughness: 0.02,
        metalness: 0.05,
        transmission: 0.98,
        ior: 1.55,
        thickness: 2.2,
        dispersion: 0.08,
        transparent: true,
        opacity: 1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.0,
        specularIntensity: 1.0,
        side: THREE.DoubleSide
    });
};

const createOpaqueMaterial = (colorTint = 0xcae1e8) => {
    return new THREE.MeshPhysicalMaterial({
        color: colorTint,
        roughness: 1,
        metalness: 0,
        // transmission: 0,
        // ior: 1.55,
        thickness: 5.5,
        dispersion: 0.08,
        transparent: false,
        opacity: 1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.0,
        specularIntensity: 1.0,
        side: THREE.DoubleSide
    });
};

const glassGroup = new THREE.Group();
scene.add(glassGroup);

// Central Primary Glass Sphere (Acts as the primary prism)
const SPHERE_RADIUS = 1.5;
const sphereGeo = new THREE.SphereGeometry(SPHERE_RADIUS, 128, 128);
const glassSphere = new THREE.Mesh(sphereGeo, createGlassMaterial(0xdbeafe));
glassGroup.add(glassSphere);

// Surrounding Glass Torus (Outer Ring)
const torusGeo = new THREE.TorusGeometry(2.4, 0.35, 32, 200);
const glassTorus = new THREE.Mesh(torusGeo, createGlassMaterial(0xbae6fd));
// glassTorus.position.z = -0.4;
glassTorus.scale.set(1.0, 1.0, 0.22); // Squish along Z-axis for ring profile
glassGroup.add(glassTorus);

// Floating Secondary Glass Moons (Orbital Orbs)
// const smallSphereGeo = new THREE.CapsuleGeometry(1, 3, 10, 20, 1);
const smallSphereGeo = new THREE.SphereGeometry(0.35, 64, 64);

// Moon 1 (Inner, faster orbit)
const moon1 = new THREE.Mesh(smallSphereGeo, createGlassMaterial(0xfbcfe8));
// const moon1 = new THREE.Mesh(smallSphereGeo, createOpaqueMaterial());
glassGroup.add(moon1);

// Moon 2 (Outer, tilted elliptical orbit)
const moon2 = new THREE.Mesh(smallSphereGeo, createGlassMaterial(0xfde68a));
// const moon2 = new THREE.Mesh(smallSphereGeo, createOpaqueMaterial());
glassGroup.add(moon2);

// Moon 3 (Distant high-inclination orbit)
const smallSphereGeo2 = new THREE.SphereGeometry(0.3, 64, 64);
// const smallSphereGeo2 = new THREE.CapsuleGeometry(1, 3, 10, 20, 1);
const moon3 = new THREE.Mesh(smallSphereGeo2, createGlassMaterial(0xc7d2fe));
// const moon3 = new THREE.Mesh(smallSphereGeo2, createOpaqueMaterial());
glassGroup.add(moon3);

// ---------------------------------------------------------------------
// 4. Dynamic Split Laser & Refraction Ray System
// ---------------------------------------------------------------------
// Group for holding dynamic laser line geometries
const laserGroup = new THREE.Group();
scene.add(laserGroup);

// Helper function to create cylinder beams between two 3D points
function createBeamMesh(radius, color, opacity = 0.9) {
    const geo = new THREE.CylinderGeometry(radius, radius, 1, 16);
    geo.translate(0, 0.5, 0); // Orient origin to base
    geo.rotateX(Math.PI / 2); // Point along +Z vector

    const mat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: opacity,
        blending: THREE.AdditiveBlending
    });
    return new THREE.Mesh(geo, mat);
}

function updateBeamTransform(beamMesh, startPoint, endPoint) {
    const distance = startPoint.distanceTo(endPoint);
    beamMesh.scale.set(1, 1, distance);
    beamMesh.position.copy(startPoint);
    beamMesh.lookAt(endPoint);
}

// Beam Meshes:
// 1. Incoming Laser Beam
const incomingBeam = createBeamMesh(0.025, 0xffffff, 0.95);
laserGroup.add(incomingBeam);

// 2. Internal Refracted Laser Beam (Inside sphere)
const internalBeam = createBeamMesh(0.02, 0xffffff, 0.6);
laserGroup.add(internalBeam);

// 3. Outgoing Chromatic Rainbow Split Beams (Red, Green, Blue Spectrum Rays)
const redSpectralBeam = createBeamMesh(0.018, 0xff0000, 0.9);
const orangeSpectralBeam = createBeamMesh(0.018, 0xffa500, 0.9);
const greenSpectralBeam = createBeamMesh(0.018, 0x00ff00, 0.9);
const cyanSpectralBeam = createBeamMesh(0.018, 0x00a5ff, 0.9);
const blueSpectralBeam = createBeamMesh(0.018, 0x0000ff, 0.9);

laserGroup.add(redSpectralBeam);
laserGroup.add(orangeSpectralBeam);
laserGroup.add(greenSpectralBeam);
laserGroup.add(cyanSpectralBeam);
laserGroup.add(blueSpectralBeam);

// Optical Constants
const IOR_AIR = 1.0;
const IOR_GLASS = 1.55;

// Vector allocators to prevent garbage collection frame drops
const vLaserOrigin = new THREE.Vector3();
const vLaserDir = new THREE.Vector3();
const vEntryPos = new THREE.Vector3();
const vEntryNormal = new THREE.Vector3();
const vInternalDir = new THREE.Vector3();
const vExitPos = new THREE.Vector3();
const vExitNormal = new THREE.Vector3();
const vExitDirRed = new THREE.Vector3();
const vExitDirOrange = new THREE.Vector3();
const vExitDirGreen = new THREE.Vector3();
const vExitDirCyan = new THREE.Vector3();
const vExitDirBlue = new THREE.Vector3();

/**
 * Snell's Law Vector Refraction Calculation
 * Refracts incoming vector I relative to normal N using refractive index ratio (eta)
 */
function refractVector(I, N, eta, targetVector) {
    const cosI = -Math.max(-1, Math.min(1, I.dot(N)));
    const k = 1 - eta * eta * (1 - cosI * cosI);
    if (k < 0) {
        // Total internal reflection: fallback to zero vector
        targetVector.set(0, 0, 0);
    } else {
        targetVector.copy(I).multiplyScalar(eta).addScaledVector(N, eta * cosI - Math.sqrt(k)).normalize();
    }
    return targetVector;
}

function calculateLaserRefraction(time) {
    // Source origin of incoming laser (top-left offscreen)
    vLaserOrigin.set(
        -7 + Math.sin(time * 0.3) * 0.5,
        4 + Math.cos(time * 0.2) * 0.5,
        0
    );

    // Aim target towards central sphere center with subtle oscillation
    const targetPoint = new THREE.Vector3(
        Math.sin(time * 0.4) * 0.3,
        Math.cos(time * 0.3) * 0.3,
        0
    );

    vLaserDir.subVectors(targetPoint, vLaserOrigin).normalize();

    // Calculate intersection with central sphere (centered at glassGroup position)
    const sphereCenter = glassSphere.getWorldPosition(new THREE.Vector3());
    const oc = new THREE.Vector3().subVectors(vLaserOrigin, sphereCenter);

    const b = oc.dot(vLaserDir);
    const c = oc.dot(oc) - (SPHERE_RADIUS * SPHERE_RADIUS);
    const discriminant = b * b - c;

    if (discriminant > 0) {
        // First intersection point (Laser enters glass)
        const t1 = -b - Math.sqrt(discriminant);
        vEntryPos.copy(vLaserOrigin).addScaledVector(vLaserDir, t1);

        // Normal at entry surface pointing outward
        vEntryNormal.subVectors(vEntryPos, sphereCenter).normalize();

        // Refract incoming ray into glass (Snell's Law: air -> glass)
        refractVector(vLaserDir, vEntryNormal, IOR_AIR / IOR_GLASS, vInternalDir);

        // Internal ray travel distance to exit surface
        const internalDot = vInternalDir.dot(vEntryNormal);
        const internalDist = -2 * SPHERE_RADIUS * internalDot;

        vExitPos.copy(vEntryPos).addScaledVector(vInternalDir, Math.max(0.1, internalDist));
        vExitNormal.subVectors(vExitPos, sphereCenter).normalize();

        // Calculate chromatic dispersion angles (Red, Green, Blue refraction indices)
        // Red light refracts slightly less, Blue light refracts slightly more
        const etaRed = IOR_GLASS / (IOR_AIR * 0.8);
        const etaOrange = IOR_GLASS / (IOR_AIR * 0.9);
        const etaGreen = IOR_GLASS / IOR_AIR;
        const etaCyan = IOR_GLASS / (IOR_AIR * 1.1);
        const etaBlue = IOR_GLASS / (IOR_AIR * 1.2);

        const exitNormalInward = vExitNormal.clone().negate();
        refractVector(vInternalDir, exitNormalInward, etaRed, vExitDirRed);
        refractVector(vInternalDir, exitNormalInward, etaOrange, vExitDirOrange);
        refractVector(vInternalDir, exitNormalInward, etaGreen, vExitDirGreen);
        refractVector(vInternalDir, exitNormalInward, etaCyan, vExitDirCyan);
        refractVector(vInternalDir, exitNormalInward, etaBlue, vExitDirBlue);

        // Update beam geometry transformations
        updateBeamTransform(incomingBeam, vLaserOrigin, vEntryPos);
        updateBeamTransform(internalBeam, vEntryPos, vExitPos);

        const rayLength = 9;
        updateBeamTransform(redSpectralBeam, vExitPos, vExitPos.clone().addScaledVector(vExitDirRed, rayLength));
        updateBeamTransform(orangeSpectralBeam, vExitPos, vExitPos.clone().addScaledVector(vExitDirOrange, rayLength));
        updateBeamTransform(greenSpectralBeam, vExitPos, vExitPos.clone().addScaledVector(vExitDirGreen, rayLength));
        updateBeamTransform(cyanSpectralBeam, vExitPos, vExitPos.clone().addScaledVector(vExitDirCyan, rayLength));
        updateBeamTransform(blueSpectralBeam, vExitPos, vExitPos.clone().addScaledVector(vExitDirBlue, rayLength));
    }
}

// ---------------------------------------------------------------------
// 5. Interactive Mouse Parallax Tracking
// ---------------------------------------------------------------------
let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;

window.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
    mouseY = (event.clientY - window.innerHeight / 2) / (window.innerHeight / 2);
});

// ---------------------------------------------------------------------
// 6. Continuous Autonomous Animation & Render Loop
// ---------------------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const elapsedTime = clock.getElapsedTime();

    // Smooth interpolation (lerp) toward mouse coordinates
    targetX += (mouseX - targetX) * 0.05;
    targetY += (mouseY - targetY) * 0.05;

    // Continuous organic rotation of the main glass cluster
    glassGroup.rotation.y = elapsedTime * 0.15 + targetX * 0.4;
    glassGroup.rotation.x = Math.sin(elapsedTime * 0.1) * 0.2 + targetY * 0.4;

    // Independent rotations for background ring
    glassTorus.rotation.z = elapsedTime * 0.2;

    // -----------------------------------------------------------------
    // Independent Moon Orbital Dynamics
    // -----------------------------------------------------------------
    // Moon 1: Fast circular horizontal orbit around the central sphere
    const orbit1Speed = elapsedTime * 0.8;
    const orbit1Radius = 2.7;
    moon1.position.set(
        Math.cos(orbit1Speed) * orbit1Radius,
        Math.sin(elapsedTime * 1.2) * 0.3, // Gentle vertical bobbing
        Math.sin(orbit1Speed) * orbit1Radius
    );
    moon1.rotation.y = elapsedTime * 1.5;

    // Moon 2: Tilted elliptical orbit crossing behind and in front of the prism
    const orbit2Speed = elapsedTime * 0.5 + Math.PI;
    const orbit2RadiusX = 3.2;
    const orbit2RadiusZ = 2.2;
    const tiltAngle = Math.PI / 6; // 30-degree orbital tilt

    const rawX = Math.cos(orbit2Speed) * orbit2RadiusX;
    const rawY = Math.sin(orbit2Speed) * orbit2RadiusZ;

    moon2.position.set(
        rawX * Math.cos(tiltAngle) - rawY * Math.sin(tiltAngle),
        rawX * Math.sin(tiltAngle) + rawY * Math.cos(tiltAngle),
        Math.sin(orbit2Speed * 0.7) * 1.5 - 0.5
    );
    moon2.rotation.x = elapsedTime * 0.9;
    moon2.rotation.z = elapsedTime * 1.1;

    // Moon 3: Small outer polar orbit passing over the top/bottom poles
    const orbit3Speed = elapsedTime * 0.35;
    const orbit3Radius = 3.8;
    moon3.position.set(
        Math.sin(elapsedTime * 0.6) * 0.5,
        Math.cos(orbit3Speed) * orbit3Radius,
        Math.sin(orbit3Speed) * orbit3Radius
    );
    moon3.rotation.y = elapsedTime * -2.0;

    // Calculate dynamic optical laser refraction
    calculateLaserRefraction(elapsedTime);

    renderer.render(scene, camera);
}

// Initialize animation loop and responsive window handling
window.onload = function () {
    animate();
};

// ---------------------------------------------------------------------
// 7. Responsive Window Resize Handling
// ---------------------------------------------------------------------
window.addEventListener('resize', () => {
    resizeRenderer();
});