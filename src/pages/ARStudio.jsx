import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import { ArrowLeft, Sparkles, Droplet, Eye, Scissors, Palette, Loader2, X } from 'lucide-react';
import './ARStudio.css';

const FaceMeshClass = window.FaceMesh;
const CameraClass = window.Camera;
// We will import vision module dynamically at runtime since it's ESM-only from CDN
let ImageSegmenter, FilesetResolver;

// ─── PALETTES ────────────────────────────────────────────────
const LIPSTICK_PALETTE = [
  { id: 'ruby', name: 'Ruby Glow', color: 'rgba(155, 17, 30, 0.55)' },
  { id: 'nude', name: 'Nude Velvet', color: 'rgba(188, 133, 113, 0.55)' },
  { id: 'mauve', name: 'Mauve Rush', color: 'rgba(145, 95, 109, 0.55)' },
  { id: 'coral', name: 'Coral Pop', color: 'rgba(255, 127, 80, 0.55)' },
  { id: 'espresso', name: 'Dark Mocha', color: 'rgba(84, 52, 49, 0.55)' },
  { id: 'rose', name: 'Parisian Rose', color: 'rgba(224, 110, 127, 0.55)' },
  { id: 'plum', name: 'Midnight Plum', color: 'rgba(103, 44, 110, 0.55)' },
];

const BLUSH_PALETTE = [
  { id: 'confident', name: 'Confident Pink', color: 'rgba(230, 80, 120, 0.40)' },
  { id: 'fuchsia', name: 'Fuchsia Glow', color: 'rgba(255, 50, 150, 0.40)' },
  { id: 'peach', name: 'Peach Glow', color: 'rgba(255, 160, 130, 0.38)' },
  { id: 'rosewood', name: 'Rosewood', color: 'rgba(200, 100, 110, 0.38)' },
  { id: 'berry', name: 'Berry Flush', color: 'rgba(180, 50, 90, 0.38)' },
  { id: 'sunset', name: 'Sunset Bronze', color: 'rgba(220, 140, 80, 0.35)' },
  { id: 'cherry', name: 'Cherry Blossom', color: 'rgba(240, 110, 140, 0.38)' },
];

const EYELINER_PALETTE = [
  { id: 'jet', name: 'Jet Black', color: 'rgba(10, 10, 10, 0.85)' },
  { id: 'brown', name: 'Dark Brown', color: 'rgba(60, 30, 15, 0.80)' },
  { id: 'navy', name: 'Midnight Navy', color: 'rgba(15, 20, 60, 0.80)' },
  { id: 'charcoal', name: 'Smoky Grey', color: 'rgba(50, 50, 55, 0.75)' },
  { id: 'emerald', name: 'Emerald', color: 'rgba(10, 60, 40, 0.75)' },
  { id: 'plumE', name: 'Deep Plum', color: 'rgba(60, 15, 50, 0.75)' },
];

// Trending 2026 hair colors
const HAIR_PALETTE = [
  { id: 'dgold',     name: 'Dark Golden',     r: 160, g: 120, b: 50,  strength: 0.75, lighten: 0.15 },
  { id: 'honey',     name: 'Honey Blonde',    r: 210, g: 175, b: 100, strength: 0.80, lighten: 0.30 },
  { id: 'medgold',   name: 'Med Golden Blonde',r: 195, g: 160, b: 80,  strength: 0.80, lighten: 0.25 },
  { id: 'burgundy',  name: 'Burgundy',        r: 130, g: 20,  b: 35,  strength: 0.75, lighten: 0 },
  { id: 'copper',    name: 'Copper',           r: 190, g: 100, b: 45,  strength: 0.75, lighten: 0.10 },
  { id: 'ash',       name: 'Ash Brown',        r: 110, g: 95,  b: 80,  strength: 0.70, lighten: 0 },
  { id: 'chocolate', name: 'Chocolate',        r: 75,  g: 40,  b: 22,  strength: 0.75, lighten: 0 },
  { id: 'mahogany',  name: 'Mahogany',         r: 110, g: 35,  b: 30,  strength: 0.75, lighten: 0 },
  { id: 'platinum',  name: 'Platinum Blonde',  r: 230, g: 220, b: 195, strength: 0.85, lighten: 0.40 },
  { id: 'caramel',   name: 'Caramel',          r: 185, g: 130, b: 65,  strength: 0.75, lighten: 0.12 },
];

const EYESHADOW_PALETTE = [
  { id: 'champagne', name: 'Champagne',     color: 'rgba(220, 190, 150, 0.45)' },
  { id: 'rosegold',  name: 'Rose Gold',     color: 'rgba(200, 140, 130, 0.45)' },
  { id: 'bronze',    name: 'Bronze Shimmer', color: 'rgba(160, 110, 60, 0.50)' },
  { id: 'smoky',     name: 'Smoky Noir',    color: 'rgba(40, 35, 35, 0.50)' },
  { id: 'plumS',     name: 'Plum Luxe',     color: 'rgba(90, 40, 80, 0.45)' },
  { id: 'emeraldS',  name: 'Emerald Dream', color: 'rgba(30, 80, 60, 0.45)' },
  { id: 'taupe',     name: 'Taupe Matte',   color: 'rgba(140, 120, 105, 0.45)' },
  { id: 'navy',      name: 'Navy Velvet',   color: 'rgba(25, 30, 70, 0.45)' },
];

const PALETTES = { lips: LIPSTICK_PALETTE, blush: BLUSH_PALETTE, eyeliner: EYELINER_PALETTE, eyeshadow: EYESHADOW_PALETTE, hair: HAIR_PALETTE };

// ─── LANDMARKS ───────────────────────────────────────────────
const LIPS_UPPER_OUTER = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291];
const LIPS_UPPER_INNER = [291, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191, 78, 61];
const LIPS_LOWER_OUTER = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291];
const LIPS_LOWER_INNER = [291, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95, 78, 61];
// Blush: computed dynamically from eye+jaw landmarks (no static indices)
// Upper lash line (tighter fit than eye_upper)
const LEFT_LASH_LINE  = [33, 246, 161, 160, 159, 158, 157, 173, 133];
const RIGHT_LASH_LINE = [263, 466, 388, 387, 386, 385, 384, 398, 362];
// Outer and inner corners for wing calculation
const LEFT_OUTER_CORNER = 33, LEFT_INNER_CORNER = 133;
const RIGHT_OUTER_CORNER = 263, RIGHT_INNER_CORNER = 362;
// Lower lid outer part for wing direction
const LEFT_LOWER_OUTER = 7, RIGHT_LOWER_OUTER = 249;
// Eyeshadow: upper eyelid region (lash line → crease)
const LEFT_SHADOW  = [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7];
const RIGHT_SHADOW = [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249];
// Upper lid crease (top boundary for eyeshadow gradient)
const LEFT_CREASE  = [130, 25, 110, 24, 23, 22, 26, 112];
const RIGHT_CREASE = [359, 255, 339, 254, 253, 252, 256, 341];
// Face oval for hair masking
const FACE_OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];

export default function ARStudio() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('lips');
  const [appliedShades, setAppliedShades] = useState({ lips: LIPSTICK_PALETTE[0], blush: null, eyeliner: null, eyeshadow: null, hair: null });
  const [isReady, setIsReady] = useState(false);
  const [errorHeader, setErrorHeader] = useState(null);

  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const faceMeshRef = useRef(null);
  const segRef = useRef(null);
  const cameraRef = useRef(null);
  const segMaskRef = useRef(null); // latest segmentation mask
  const offCanvasRef = useRef(null); // offscreen canvas for hair

  const appliedRef = useRef(appliedShades);
  useEffect(() => { appliedRef.current = appliedShades; }, [appliedShades]);

  const categories = [
    { id: 'lips', name: 'Lips', icon: <Droplet size={20} /> },
    { id: 'blush', name: 'Blush', icon: <Sparkles size={20} /> },
    { id: 'eyeshadow', name: 'Shadow', icon: <Palette size={20} /> },
    { id: 'eyeliner', name: 'Liner', icon: <Eye size={20} /> },
    { id: 'hair', name: 'Hair', icon: <Scissors size={20} /> },
  ];

  const selectShade = (shade) => setAppliedShades(prev => ({ ...prev, [activeTab]: shade }));
  const clearCategory = (cat) => setAppliedShades(prev => ({ ...prev, [cat]: null }));

  // ─── Init AR engine ─────────────────────────────────────────
  useEffect(() => {
    async function initAR() {
      try {
        // 1. Dynamic import for the new Tasks Vision API
        const visionModule = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs");
        ImageSegmenter = visionModule.ImageSegmenter;
        FilesetResolver = visionModule.FilesetResolver;

        if (!FaceMeshClass || !FilesetResolver || !ImageSegmenter) { 
          setErrorHeader("AR Engine Initializing..."); 
        }

        // 2. Initialize Face Mesh (Legacy API)
        const fm = new FaceMeshClass({ locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${f}` });
        fm.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
        fm.onResults(r => { onFaceMeshResults(r); if (!isReady) setIsReady(true); });
        faceMeshRef.current = fm;

        // 3. Initialize Hair Segmenter (New API)
        const visionAssets = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm");
        const segmenter = await ImageSegmenter.createFromOptions(visionAssets, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-assets/hair_segmenter.tflite",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          outputCategoryMask: true,
          outputConfidenceMasks: false
        });
        segRef.current = segmenter;

        offCanvasRef.current = document.createElement('canvas');
      } catch (err) {
        console.error("AR Init error:", err);
        setErrorHeader("Could not load AR modules. Please refresh.");
      }
    }

    initAR();

    return () => { 
      faceMeshRef.current?.close(); 
      segRef.current?.close(); 
      cameraRef.current?.stop(); 
    };
  }, []);

  const latestLandmarksRef = useRef(null);

  const onFaceMeshResults = (results) => {
    if (!canvasRef.current || !webcamRef.current?.video) return;
    const video = webcamRef.current.video;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
      const lm = results.multiFaceLandmarks[0];
      latestLandmarksRef.current = lm;
      const shades = appliedRef.current;

      if (shades.lips)      drawLips(ctx, lm, shades.lips.color);
      if (shades.blush)     drawBlush(ctx, lm, shades.blush.color);
      if (shades.eyeshadow) drawEyeshadow(ctx, lm, shades.eyeshadow.color);
      if (shades.eyeliner)  drawEyeliner(ctx, lm, shades.eyeliner.color);
      if (shades.hair)      drawHair(ctx, lm, shades.hair);
    }
    ctx.restore();
  };

  // ─── Lips ──────────────────────────────────────────────────
  const drawLips = (ctx, lm, color) => {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    const fill = (indices) => {
      ctx.beginPath();
      indices.forEach((idx, i) => { const p = lm[idx]; i === 0 ? ctx.moveTo(p.x*w, p.y*h) : ctx.lineTo(p.x*w, p.y*h); });
      ctx.closePath(); ctx.fill();
    };
    ctx.fillStyle = color;
    ctx.globalCompositeOperation = 'multiply';
    fill([...LIPS_UPPER_OUTER, ...LIPS_UPPER_INNER]);
    fill([...LIPS_LOWER_OUTER, ...LIPS_LOWER_INNER]);
    ctx.globalCompositeOperation = 'source-over';
  };

  // ─── Blush (L'Oréal Professional Positioning) ──────────────
  const drawBlush = (ctx, lm, color) => {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    const m = color.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)/);
    if (!m) return;
    const [, r, g, b, a] = m;
    const baseAlpha = parseFloat(a);

    // Compute Blush center to match the USER's specific marked boxes:
    // x = Shifting more toward the face edge (75% face edge, 25% nose)
    // y = Shifting lower (40% eye level, 60% mouth level)
    const computeCheek = (edgeIdx, noseIdx, eyeBotIdx, mouthIdx) => {
      const edge = lm[edgeIdx], nose = lm[noseIdx], bottom = lm[eyeBotIdx], mouth = lm[mouthIdx];
      return {
        x: edge.x * 0.75 + nose.x * 0.25,
        y: bottom.y * 0.4 + mouth.y * 0.6,
      };
    };

    const leftCheek  = computeCheek(234, 168, 145, 61);
    const rightCheek = computeCheek(454, 168, 374, 291);

    // Oval-shaped brush for that "contour" look
    const faceW = Math.abs(lm[234].x - lm[454].x) * w;
    const radX = faceW * 0.24;
    const radY = faceW * 0.18;

    const paintCheek = (cheek) => {
      const cx = cheek.x * w, cy = cheek.y * h;
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radX);
      grad.addColorStop(0,   `rgba(${r},${g},${b},${baseAlpha})`);
      grad.addColorStop(0.5, `rgba(${r},${g},${b},${baseAlpha*0.4})`);
      grad.addColorStop(1,   `rgba(${r},${g},${b},0)`);
      
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.translate(cx, cy);
      ctx.scale(1, radY / radX); // Squish vertically into an oval
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, 0, radX, 0, Math.PI*2); ctx.fill();
      ctx.restore();
    };
    paintCheek(leftCheek); paintCheek(rightCheek);
  };

  // ─── Eyeliner (Professional Tapered Flick) ─────────────────
  const drawEyeliner = (ctx, lm, color) => {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    
    const drawLid = (indices) => {
      ctx.strokeStyle = color;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.globalCompositeOperation = 'multiply';

      const pts = indices.map(i => ({ x: lm[i].x * w, y: lm[i].y * h }));

      // 1. Draw smooth lid line
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 0; i < pts.length - 1; i++) {
        const xc = (pts[i].x + pts[i + 1].x) / 2;
        const yc = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
      }
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // 2. Pro Wing: Follow lid trajectory outward
      const wingStart = pts[0]; // Outer corner
      const secondPt = pts[1];  // Next point on lid
      
      // Vector from first lid point back to outer corner
      const dx = (wingStart.x - secondPt.x);
      const dy = (wingStart.y - secondPt.y);
      const lidAngle = Math.atan2(dy, dx);
      
      // Rotate 20 degrees upward from lid path
      const flickAngle = lidAngle - 0.35; 
      const flickLen = Math.sqrt(dx*dx + dy*dy) * 2.2; // Based on local lid scale

      const wingEnd = {
        x: wingStart.x + Math.cos(flickAngle) * flickLen,
        y: wingStart.y + Math.sin(flickAngle) * flickLen
      };

      // Tapered wing flick
      ctx.beginPath();
      ctx.moveTo(wingStart.x, wingStart.y);
      ctx.lineTo(wingEnd.x, wingEnd.y);
      ctx.stroke();

      ctx.globalCompositeOperation = 'source-over';
    };

    drawLid(LEFT_LASH_LINE);
    drawLid(RIGHT_LASH_LINE);
  };

  // ─── Eyeshadow ─────────────────────────────────────────────
  const drawEyeshadow = (ctx, lm, color) => {
    const w = ctx.canvas.width, h = ctx.canvas.height;

    const paintLid = (lashIndices, creaseIndices) => {
      ctx.beginPath();
      lashIndices.forEach((idx, i) => {
        const p = lm[idx];
        i === 0 ? ctx.moveTo(p.x * w, p.y * h) : ctx.lineTo(p.x * w, p.y * h);
      });
      for (let i = creaseIndices.length - 1; i >= 0; i--) {
        const p = lm[creaseIndices[i]];
        ctx.lineTo(p.x * w, p.y * h);
      }
      ctx.closePath();

      const topPt = lm[creaseIndices[Math.floor(creaseIndices.length / 2)]];
      const botPt = lm[lashIndices[Math.floor(lashIndices.length / 2)]];
      const grad = ctx.createLinearGradient(
        topPt.x * w, topPt.y * h,
        botPt.x * w, botPt.y * h
      );

      const m = color.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)/);
      if (!m) { ctx.fillStyle = color; ctx.fill(); return; }
      const [, r, g, b, a] = m;
      const alpha = parseFloat(a);

      grad.addColorStop(0,   `rgba(${r},${g},${b},${alpha * 0.9})`);
      grad.addColorStop(0.6, `rgba(${r},${g},${b},${alpha * 0.5})`);
      grad.addColorStop(1,   `rgba(${r},${g},${b},${alpha * 0.15})`);

      ctx.fillStyle = grad;
      ctx.globalCompositeOperation = 'multiply';
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    };

    paintLid(LEFT_LASH_LINE, LEFT_CREASE);
    paintLid(RIGHT_LASH_LINE, RIGHT_CREASE);
  };

  // ─── Hair Color (ImageSegmenter approach) ──────────────────
  const drawHair = (ctx, lm, shade) => {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    const mask = segMaskRef.current;
    if (!mask) return;

    const oc = offCanvasRef.current;
    if (oc.width !== w || oc.height !== h) { oc.width = w; oc.height = h; }
    const octx = oc.getContext('2d');
    octx.clearRect(0, 0, w, h);

    // Step 1: Draw the hair segmentation mask onto offscreen canvas
    octx.drawImage(mask, 0, 0, w, h);

    // Step 1b: Convert Category Index (1 for hair) → Proper Alpha Mask
    // CategoryMask.canvas has category index in the RED channel.
    // We need: Red=1 means Alpha=255, anything else means Alpha=0.
    const imgData = octx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const category = d[i]; 
      if (category === 1) {
        d[i+3] = 255; // Full opacity for hair pixels
        d[i] = d[i+1] = d[i+2] = 255; // White for 'source-in'
      } else {
        d[i+3] = 0; // Transparent for background
      }
    }
    octx.putImageData(imgData, 0, 0);

    // Step 2: Fill the hair alpha region with target color
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = `rgb(${shade.r}, ${shade.g}, ${shade.b})`;
    octx.fillRect(0, 0, w, h);
    octx.globalCompositeOperation = 'source-over';

    // Step 3: Composite onto main canvas
    ctx.save();
    // We already moved to mirrored space in onFaceMeshResults, 
    // leave the transform alone so the mask aligns with the video.
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = shade.strength;
    ctx.drawImage(oc, 0, 0);

    // For blonde/light shades: second pass with 'lighten' to brighten dark hair
    if (shade.lighten > 0) {
      ctx.globalCompositeOperation = 'lighten';
      ctx.globalAlpha = shade.lighten;
      ctx.drawImage(oc, 0, 0);
    }

    ctx.globalAlpha = 1.0;
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  };

  // ─── Camera ────────────────────────────────────────────────
  const startCamera = () => {
    if (!webcamRef.current?.video) return;
    const video = webcamRef.current.video;

    const cam = new CameraClass(video, {
      onFrame: async () => {
        if (!webcamRef.current?.video) return;
        const vid = webcamRef.current.video;
        // Face Mesh
        if (faceMeshRef.current) await faceMeshRef.current.send({ image: vid });
        // Hair Segmenter (New API)
        if (segRef.current && appliedRef.current.hair) {
          const result = await segRef.current.segmentForVideo(vid, performance.now());
          if (result.categoryMask) {
            segMaskRef.current = result.categoryMask.canvas;
          }
        }
      },
      width: 640, height: 480
    });
    cam.start();
    cameraRef.current = cam;
  };

  const currentPalette = PALETTES[activeTab] || [];
  const currentShade = appliedShades[activeTab];

  // For hair palette, swatch color is computed differently
  const getSwatchBg = (shade) => {
    if (shade.r !== undefined) return `rgb(${shade.r}, ${shade.g}, ${shade.b})`; // hair
    return shade.color.replace(/[\d.]+\)$/, '1)');
  };

  return (
    <div className="studio-container animate-fade-in">
      <header className="studio-header glass-panel">
        <button className="btn-icon-glass" onClick={() => navigate('/')}>
          <ArrowLeft size={24} />
        </button>
        <div className="header-info">
          <h2>{errorHeader || (isReady ? "Try On Studio" : "Loading AR...")}</h2>
          {isReady && (
            <div className="applied-tags">
              {appliedShades.lips && <span className="tag">💋 {appliedShades.lips.name}</span>}
              {appliedShades.blush && <span className="tag">🌸 {appliedShades.blush.name}</span>}
              {appliedShades.eyeliner && <span className="tag">👁️ {appliedShades.eyeliner.name}</span>}
              {appliedShades.hair && <span className="tag">💇 {appliedShades.hair.name}</span>}
            </div>
          )}
        </div>
        <div style={{ width: 48 }}></div>
      </header>

      <main className="studio-main">
        <div className="webcam-wrapper glass-panel">
          <Webcam ref={webcamRef} className="webcam-video hidden-video" mirrored={false}
            onUserMedia={startCamera} onUserMediaError={() => setErrorHeader("Camera access denied")}
            videoConstraints={{ facingMode: "user" }} />
          <canvas ref={canvasRef} className="ar-canvas" />
          {!isReady && !errorHeader && (
            <div className="loading-overlay"><Loader2 className="spinner" /><p>Applying Cosmetic Engine...</p></div>
          )}
        </div>
      </main>

      <footer className="studio-footer glass-panel">
        <div className="category-tabs">
          {categories.map(cat => (
            <button key={cat.id}
              className={`tab-btn ${activeTab === cat.id ? 'active' : ''} ${appliedShades[cat.id] ? 'has-effect' : ''}`}
              onClick={() => setActiveTab(cat.id)}>
              {cat.icon}
              <span>{cat.name}</span>
              {appliedShades[cat.id] && <span className="dot-active"></span>}
            </button>
          ))}
        </div>

        <div className="product-carousel">
          <div className={`swatch-wrapper ${!currentShade ? 'selected' : ''}`} onClick={() => clearCategory(activeTab)}>
            <div className="color-swatch-pro swatch-none"><X size={18} /></div>
            <span>None</span>
          </div>
          {currentPalette.map(shade => (
            <div key={shade.id}
              className={`swatch-wrapper ${currentShade?.id === shade.id ? 'selected' : ''}`}
              onClick={() => selectShade(shade)}>
              <div className="color-swatch-pro" style={{ background: getSwatchBg(shade) }}></div>
              <span>{shade.name}</span>
            </div>
          ))}
        </div>
      </footer>
    </div>
  );
}
