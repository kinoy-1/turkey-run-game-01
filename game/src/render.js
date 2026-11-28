// Every pixel of Gobble Run is drawn here with canvas paths: Giblet the turkey, Farmer
// Bram, the farmyard, the kitchen and the forest, the HUD, and the title and end
// screens. No image files — the art is the code, so it loads offline from game/ alone.
import { ESCAPE_DISTANCE, GROUND_Y, PLAYER_X, RELICS, STAGES, TURKEY, VIEW } from './config.js';
import { farmerScreenX } from './farmer.js';
import { KIND_CORN, KIND_HAYSTACK, KIND_OBSTACLE, KIND_RELIC } from './obstacles.js';
import { escapeProgress, stageFor } from './stages.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const RELIC_ICONS = { 'golden-corn': '🌽', 'lucky-feather': '🪶', 'pumpkin-charm': '🎃' };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = { x: 1, y: 1 };
  let scroll = 0;

  // A tile of film grain: drawn faintly over the finished frame, it keeps the flat
  // autumn colours from looking printed and gives the screenshots their texture.
  const grain = document.createElement('canvas');
  grain.width = 256;
  grain.height = 256;
  const grainCtx = grain.getContext('2d');
  const grainData = grainCtx.createImageData(256, 256);
  let grainSeed = 123456789;
  for (let i = 0; i < grainData.data.length; i += 4) {
    grainSeed = (grainSeed * 1103515245 + 12345) & 0x7fffffff;
    const v = 118 + (grainSeed % 64);
    grainData.data[i] = v;
    grainData.data[i + 1] = v;
    grainData.data[i + 2] = v;
    grainData.data[i + 3] = 255;
  }
  grainCtx.putImageData(grainData, 0, 0);

  function drawGrain(distance) {
    ctx.save();
    ctx.globalAlpha = 0.05;
    const ox = Math.floor(distance * 3) % 256;
    const oy = Math.floor(distance * 2) % 256;
    for (let x = -ox; x < VIEW.width; x += 256) {
      for (let y = -oy; y < VIEW.height; y += 256) {
        ctx.drawImage(grain, x, y);
      }
    }
    ctx.restore();
  }

  function drawClouds(distance) {
    ctx.fillStyle = 'rgba(255, 248, 230, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const x = ((i * 360 - distance * 8) % 1500 + 1500) % 1500 - 120;
      const y = 60 + i * 42;
      ctx.beginPath();
      ctx.ellipse(x, y, 64, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 40, y + 6, 48, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 42, y + 8, 40, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawLeaves(distance) {
    // Autumn leaves tumbling past, their fall driven by the distance run.
    const colours = ['#e07a2e', '#c0392b', '#e8a33d', '#a8541e'];
    for (let i = 0; i < 10; i += 1) {
      const x = ((i * 173 + distance * 25) % 1400 + 1400) % 1400 - 60;
      const y = (i * 67 + distance * 14) % 520 + 40;
      const angle = Math.sin(distance * 0.05 + i) * 0.9;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = colours[i % colours.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = VIEW.width * dpr;
    canvas.height = VIEW.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale.x = canvas.clientWidth / VIEW.width || 1;
    scale.y = canvas.clientHeight / VIEW.height || 1;
  }

  function skyGradient(stage) {
    const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    g.addColorStop(0, stage.sky[0]);
    g.addColorStop(1, stage.sky[1]);
    return g;
  }

  function drawSun() {
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(1080, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(1080, 110, 78, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHills(stage, distance) {
    ctx.fillStyle = stage.id === 'forest' ? '#3d6b2f' : '#a86a35';
    for (let i = 0; i < 3; i += 1) {
      const x = ((i * 520 - (distance * 12) % 1560) + 1560) % 1560 - 200;
      ctx.beginPath();
      ctx.ellipse(x, GROUND_Y + 4, 420, 90, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStageScenery(stage, distance) {
    if (stage.id === 'farmyard') {
      // A red barn and a windmill on the horizon.
      const bx = 900 - ((distance * 30) % 1600);
      ctx.fillStyle = '#a33327';
      ctx.fillRect(bx, GROUND_Y - 150, 170, 150);
      ctx.fillStyle = '#7c241b';
      ctx.beginPath();
      ctx.moveTo(bx - 10, GROUND_Y - 150);
      ctx.lineTo(bx + 85, GROUND_Y - 210);
      ctx.lineTo(bx + 180, GROUND_Y - 150);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5e6c8';
      ctx.fillRect(bx + 66, GROUND_Y - 90, 38, 90);
      ctx.strokeStyle = '#5d3a1a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(bx + 220, GROUND_Y);
      ctx.lineTo(bx + 220, GROUND_Y - 190);
      ctx.stroke();
      ctx.beginPath();
      for (let a = 0; a < 4; a += 1) {
        const ang = a * Math.PI / 2 + distance * 0.004;
        ctx.moveTo(bx + 220, GROUND_Y - 190);
        ctx.lineTo(bx + 220 + Math.cos(ang) * 46, GROUND_Y - 190 + Math.sin(ang) * 46);
      }
      ctx.stroke();
    } else if (stage.id === 'kitchen') {
      // The farmhouse kitchen: a window, a hanging pot, a tiled wall line.
      ctx.fillStyle = 'rgba(255, 244, 214, 0.85)';
      ctx.fillRect(120, 120, 190, 150);
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(112, 112, 206, 12);
      ctx.fillRect(112, 270, 206, 12);
      ctx.fillRect(112, 112, 12, 170);
      ctx.fillRect(306, 112, 12, 170);
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(215, 120);
      ctx.lineTo(215, 270);
      ctx.moveTo(120, 195);
      ctx.lineTo(310, 195);
      ctx.stroke();
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath();
      ctx.arc(620, 150, 42, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(578, 150, 84, 10);
    } else {
      // Forest: pine silhouettes marching past.
      ctx.fillStyle = '#2f5b26';
      for (let i = 0; i < 8; i += 1) {
        const x = ((i * 190 - (distance * 40) % 1520) + 1520) % 1520 - 60;
        const h = 150 + (i % 3) * 40;
        ctx.beginPath();
        ctx.moveTo(x, GROUND_Y);
        ctx.lineTo(x + 26, GROUND_Y - h);
        ctx.lineTo(x + 52, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(x + 20, GROUND_Y - 26, 12, 26);
      }
    }
  }

  function drawGround(stage, distance) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, GROUND_Y, VIEW.width, 14);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    const offset = (distance * 55) % 90;
    for (let x = -offset; x < VIEW.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 30);
      ctx.lineTo(x + 44, GROUND_Y + 30);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 20, GROUND_Y + 70);
      ctx.lineTo(x + 64, GROUND_Y + 70);
      ctx.stroke();
    }
  }

  /** Giblet: a plump brown turkey with a fanned tail, a red wattle and running legs. */
  function drawTurkey(turkey, distance) {
    if (turkey.hidden) return; // Hidden in the haystack: only feathers poke out.
    const x = turkey.x;
    const y = turkey.y;
    const bob = turkey.grounded ? Math.sin(turkey.runPhase * 2) * 2 : 0;
    const flash = turkey.invulnerable > 0 && Math.floor(distance * 10) % 2 === 0;
    ctx.save();
    ctx.translate(x + TURKEY.width / 2, y + TURKEY.height + bob);
    if (flash) ctx.globalAlpha = 0.45;
    if (turkey.dashing) {
      // Feather Dash: a burst of golden feathers trails behind.
      ctx.fillStyle = 'rgba(255, 215, 0, 0.8)';
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.ellipse(-46 - i * 12, -20 + Math.sin(distance * 0.5 + i) * 8, 10, 5, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Tail fan.
    ctx.fillStyle = '#8a5a2b';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.32);
      ctx.beginPath();
      ctx.ellipse(-30, -34, 12, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath();
      ctx.ellipse(-30, -48, 7, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a5a2b';
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#a8763e';
    ctx.beginPath();
    ctx.ellipse(0, -26, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c08a4e';
    ctx.beginPath();
    ctx.ellipse(4, -20, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#7c4f21';
    ctx.beginPath();
    ctx.ellipse(-2, -26, 16, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Neck and head.
    ctx.fillStyle = '#a8763e';
    ctx.fillRect(16, -58, 12, 26);
    ctx.fillStyle = '#d98a94';
    ctx.beginPath();
    ctx.arc(22, -62, 11, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle, eye.
    ctx.fillStyle = '#e8a33d';
    ctx.beginPath();
    ctx.moveTo(30, -64);
    ctx.lineTo(44, -60);
    ctx.lineTo(30, -56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(28, -50, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(25, -66, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Legs: a running scissor, or tucked when sliding, or dangling in the air.
    ctx.strokeStyle = '#e8a33d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    if (turkey.sliding) {
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(18, -2);
      ctx.moveTo(6, -4);
      ctx.lineTo(28, -2);
      ctx.stroke();
    } else if (!turkey.grounded) {
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(-12, 8);
      ctx.moveTo(6, -4);
      ctx.lineTo(12, 8);
      ctx.stroke();
    } else {
      const s = Math.sin(turkey.runPhase * 2);
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(-6 + s * 12, 0);
      ctx.moveTo(6, -4);
      ctx.lineTo(6 - s * 12, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Farmer Bram: overalls, a straw hat, and the carving knife he is waving. */
  function drawFarmer(farmer, distance) {
    const x = farmerScreenX(farmer);
    const y = GROUND_Y;
    const s = Math.sin(farmer.runPhase * 2);
    ctx.save();
    ctx.translate(x + 40, y);
    // Legs.
    ctx.strokeStyle = '#2c4a7a';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.lineTo(-8 + s * 14, 0);
    ctx.moveTo(8, -34);
    ctx.lineTo(8 - s * 14, 0);
    ctx.stroke();
    // Overalls.
    ctx.fillStyle = '#2c4a7a';
    ctx.fillRect(-18, -78, 36, 46);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-18, -78, 36, 12);
    // Shirt arms and the knife.
    ctx.strokeStyle = '#e8e0c8';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(14, -66);
    ctx.lineTo(34, -52 + Math.sin(farmer.knifeAngle) * 6);
    ctx.stroke();
    ctx.save();
    ctx.translate(38, -52);
    ctx.rotate(farmer.knifeAngle - 0.5);
    ctx.fillStyle = '#d7d7d7';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(34, -2);
    ctx.lineTo(34, 4);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(-10, -5, 12, 10);
    ctx.restore();
    // Head, hat, beard, angry eyes.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(0, -92, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    ctx.beginPath();
    ctx.arc(0, -82, 11, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#e8c33d';
    ctx.beginPath();
    ctx.ellipse(0, -104, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-10, -122, 20, 18);
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(-5, -94, 2.4, 0, Math.PI * 2);
    ctx.arc(5, -94, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -100);
    ctx.lineTo(-2, -97);
    ctx.moveTo(8, -100);
    ctx.lineTo(2, -97);
    ctx.stroke();
    // Mood: a shout bubble when he is cornering the turkey.
    if (farmer.mood === 'corner') {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#1a1a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(28, -150, 112, 34, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c0392b';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('COME BACK!', 36, -128);
    }
    if (farmer.mood === 'search') {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#1a1a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(28, -150, 112, 34, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1a1a1a';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('WHERE?!', 36, -128);
    }
    ctx.restore();
  }

  function drawObstacle(e) {
    const x = e.x;
    const y = e.y;
    if (e.name === 'fence') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(x, y, 8, e.height);
      ctx.fillRect(x + e.width - 8, y, 8, e.height);
      ctx.fillStyle = '#a8763e';
      ctx.fillRect(x - 4, y + 8, e.width + 8, 10);
      ctx.fillRect(x - 4, y + 34, e.width + 8, 10);
    } else if (e.name === 'haybale') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(x + e.width / 2, y + e.height / 2, e.height / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b9822e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + e.width / 2, y + e.height / 2, e.height / 2 - 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.name === 'log') {
      ctx.fillStyle = '#6e4a26';
      ctx.fillRect(x, y, e.width, e.height);
      ctx.fillStyle = '#8a5a2b';
      ctx.beginPath();
      ctx.ellipse(x + 6, y + e.height / 2, 6, e.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4e3016';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 20, y + 8);
      ctx.lineTo(x + 70, y + 8);
      ctx.moveTo(x + 14, y + 24);
      ctx.lineTo(x + 76, y + 24);
      ctx.stroke();
    } else if (e.name === 'mud') {
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath();
      ctx.ellipse(x + e.width / 2, GROUND_Y + 2, e.width / 2, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(x + e.width / 2 - 20, GROUND_Y - 2, 18, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.name === 'pumpkin') {
      ctx.save();
      ctx.translate(x + e.width / 2, y + e.height / 2);
      ctx.rotate(e.roll);
      ctx.fillStyle = '#e07a2e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b85c1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#4e7a34';
      ctx.fillRect(-3, -30, 6, 10);
      ctx.restore();
    } else if (e.name === 'oven') {
      // The Thanksgiving oven: hot, humming, and exactly in the way.
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(x, y, e.width, e.height);
      ctx.fillStyle = '#555';
      ctx.fillRect(x + 8, y + 8, e.width - 16, 26);
      ctx.fillStyle = '#ff9d2e';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(x + 24 + i * 26, y + 21, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff5a2e';
      ctx.beginPath();
      ctx.moveTo(x + 20, y + e.height - 8);
      ctx.lineTo(x + 40, y + e.height - 44);
      ctx.lineTo(x + 60, y + e.height - 8);
      ctx.lineTo(x + 80, y + e.height - 44);
      ctx.lineTo(x + 100, y + e.height - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', x + e.width / 2, y + 62);
      ctx.fillStyle = 'rgba(255, 90, 46, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x + e.width / 2, y - 6, 46, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.name === 'knife') {
      // A carving knife swinging from a hook above.
      const top = e.y - 20;
      ctx.strokeStyle = '#c9c9c9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(e.x + e.width / 2, top - 90);
      ctx.lineTo(e.x + e.width / 2, top);
      ctx.stroke();
      ctx.fillStyle = '#d7d7d7';
      ctx.save();
      ctx.translate(e.x + e.width / 2, e.y + e.height / 2);
      ctx.rotate(Math.sin(e.swing) * 0.18);
      ctx.beginPath();
      ctx.moveTo(-6, -e.height / 2);
      ctx.lineTo(6, -e.height / 2);
      ctx.lineTo(10, e.height / 2 - 14);
      ctx.lineTo(0, e.height / 2);
      ctx.lineTo(-10, e.height / 2 - 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(-8, -e.height / 2 - 14, 16, 16);
      ctx.restore();
    }
  }

  function drawCorn(e) {
    const y = e.y + Math.sin(e.bob) * 5;
    ctx.fillStyle = '#f5c542';
    ctx.beginPath();
    ctx.ellipse(e.x + 17, y + 20, 12, 17, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a33d';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(e.x + 11 + i * 6, y + 12 + i * 5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#4e7a34';
    ctx.beginPath();
    ctx.moveTo(e.x + 17, y + 36);
    ctx.lineTo(e.x + 8, y + 44);
    ctx.lineTo(e.x + 26, y + 44);
    ctx.closePath();
    ctx.fill();
  }

  function drawHaystack(e, turkeyHidden) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.moveTo(e.x, e.y + e.height);
    ctx.quadraticCurveTo(e.x + e.width / 2, e.y - 30, e.x + e.width, e.y + e.height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b9822e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(e.x + 16 + i * 20, e.y + e.height - 6);
      ctx.lineTo(e.x + 22 + i * 20, e.y + 14);
      ctx.stroke();
    }
    if (turkeyHidden) {
      // Only the tail feathers poke out of the hay.
      ctx.fillStyle = '#8a5a2b';
      for (let i = -1; i <= 1; i += 1) {
        ctx.save();
        ctx.translate(e.x + e.width / 2, e.y + 4);
        ctx.rotate(i * 0.3);
        ctx.beginPath();
        ctx.ellipse(0, -16, 7, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawRelic(e) {
    const y = e.y + Math.sin(e.bob) * 6;
    const icon = RELIC_ICONS[e.relic.id] ?? '✦';
    ctx.fillStyle = 'rgba(255, 215, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(e.x + 28, y + 28, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(e.x + 28, y + 28, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, e.x + 28, y + 30);
    ctx.textBaseline = 'alphabetic';
  }

  function drawHearts(lives, maxLives) {
    for (let i = 0; i < maxLives; i += 1) {
      const x = 24 + i * 34;
      const y = 26;
      ctx.fillStyle = i < lives ? '#e63946' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 14, x, y - 6);
      ctx.bezierCurveTo(x + 6, y - 14, x + 12, y - 4, x, y + 8);
      ctx.fill();
    }
  }

  function drawHud(state, best) {
    // Top bar.
    ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, 64);
    drawHearts(state.lives, state.maxLives);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${state.score}`, 24, 52);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 170, 52);
    // Distance + stage progress.
    const barX = 470;
    const barW = 380;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(barX, 18, barW, 12);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(barX, 18, barW * escapeProgress(state.distance), 12);
    for (const stage of STAGES) {
      const mx = barX + (stage.from / ESCAPE_DISTANCE) * barW;
      ctx.fillStyle = '#fff';
      ctx.fillRect(mx - 1, 14, 2, 20);
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m — ${stageFor(state.distance).name}`, barX + barW / 2, 50);
    // Feather Dash meter.
    const dashX = 880;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(dashX, 18, 130, 12);
    ctx.fillStyle = state.turkey.dashMeter >= 100 ? '#7cf29c' : '#f5a623';
    ctx.fillRect(dashX, 18, 130 * (state.turkey.dashMeter / 100), 12);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(state.turkey.dashMeter >= 100 ? 'DASH READY [SHIFT]' : 'FEATHER DASH', dashX, 50);
    // Combo badge.
    if (state.combo >= 4) {
      const mult = Math.min(1 + Math.floor(state.combo / 4), 5);
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath();
      ctx.roundRect(1040, 10, 150, 44, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`CORN COMBO x${mult}`, 1115, 30);
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`${state.combo} in a row`, 1115, 47);
    }
    // Relics held.
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'left';
    state.relics.forEach((id, i) => {
      ctx.fillText(RELIC_ICONS[id] ?? '✦', 1210 + i * 28, 40);
    });
    // Farmer proximity warning.
    if (state.farmer.gap <= 9 && !state.over) {
      ctx.fillStyle = Math.floor(state.distance * 6) % 2 === 0 ? '#ff3b30' : '#fff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ THE FARMER IS RIGHT BEHIND YOU! DASH!', VIEW.width / 2, 100);
    }
    // Haystack hide prompt.
    if (state.hidePrompt) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press H to HIDE in the haystack!', VIEW.width / 2, 640);
    }
    // Banner.
    if (state.bannerTimer > 0 && state.banner) {
      ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
      const w = ctx.measureText(state.banner).width + 40;
      ctx.beginPath();
      ctx.roundRect(VIEW.width / 2 - w / 2, 120, w, 40, 10);
      ctx.fill();
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.banner, VIEW.width / 2, 147);
    }
    // Caught flash.
    if (state.caughtFlash > 0) {
      ctx.fillStyle = `rgba(255, 40, 30, ${state.caughtFlash * 0.5})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  function drawTitle(state, best) {
    // The turkey bursts out of the frame: big, mid-leap, farmer behind, corn flying.
    ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const turkey = { ...state.turkey, x: 520, y: 300, grounded: false, runPhase: 1.2, dashing: true, invulnerable: 0, sliding: false, hidden: false };
    drawTurkey(turkey, state.distance);
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 92px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#7c241b';
    ctx.lineWidth = 10;
    ctx.strokeText('GOBBLE RUN', VIEW.width / 2, 170);
    ctx.fillText('GOBBLE RUN', VIEW.width / 2, 170);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('The Great Thanksgiving Escape', VIEW.width / 2, 220);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('Thanksgiving morning. Farmer Bram has the carving knife out.', VIEW.width / 2, 470);
    ctx.fillText('Run 2,000 metres — farmyard, kitchen, forest — and do NOT become dinner.', VIEW.width / 2, 498);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('SPACE / CLICK — jump      ↓ / S — slide      SHIFT — Feather Dash      H — hide in haystack', VIEW.width / 2, 550);
    ctx.fillText('Eat corn for a Corn Combo · Grab relics · Outrun the farmer', VIEW.width / 2, 580);
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 26px sans-serif';
    const pulse = 0.7 + Math.sin(state.distance * 0.1) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', VIEW.width / 2, 640);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`Best score: ${best}`, VIEW.width / 2, 676);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.font = '20px sans-serif';
    ctx.fillText('P — resume · M — mute', VIEW.width / 2, 380);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(60, 8, 4, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 76px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#4a0d05';
    ctx.lineWidth = 8;
    ctx.strokeText('CAUGHT!', VIEW.width / 2, 260);
    ctx.fillText('CAUGHT!', VIEW.width / 2, 260);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Farmer Bram got his Thanksgiving dinner after all.', VIEW.width / 2, 320);
    ctx.font = '22px sans-serif';
    ctx.fillText(`You ran ${Math.floor(state.distance)} m · Score ${state.score} · Best ${Math.max(best, state.score)}`, VIEW.width / 2, 370);
    ctx.fillText(`Best Corn Combo: ${state.comboBest} in a row · Relics: ${state.relics.length} / 3`, VIEW.width / 2, 404);
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Press SPACE or CLICK to run again', VIEW.width / 2, 470);
  }

  function drawEscaped(state, best) {
    ctx.fillStyle = 'rgba(20, 60, 20, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Golden feathers raining.
    ctx.fillStyle = '#ffd700';
    for (let i = 0; i < 24; i += 1) {
      const fx = (i * 137 + state.distance * 3) % VIEW.width;
      const fy = (i * 89 + state.distance * 7) % 480;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 8, 4, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 76px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#1d4a12';
    ctx.lineWidth = 8;
    ctx.strokeText('ESCAPED!', VIEW.width / 2, 250);
    ctx.fillText('ESCAPED!', VIEW.width / 2, 250);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Giblet made it to the forest. No dinner today, Farmer Bram!', VIEW.width / 2, 310);
    ctx.font = '22px sans-serif';
    ctx.fillText(`2,000 m in one run · Score ${state.score} · Best ${Math.max(best, state.score)}`, VIEW.width / 2, 360);
    ctx.fillText(`Best Corn Combo: ${state.comboBest} in a row · Relics: ${state.relics.length} / 3`, VIEW.width / 2, 394);
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Press SPACE or CLICK to run again', VIEW.width / 2, 460);
  }

  return {
    resize,
    draw(state, screen, best) {
      scroll = state.distance;
      const stage = stageFor(state.distance);
      resize();
      ctx.fillStyle = skyGradient(stage);
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      drawSun();
      drawClouds(state.distance);
      drawLeaves(state.distance);
      drawHills(stage, state.distance);
      drawStageScenery(stage, state.distance);
      drawGround(stage, state.distance);
      for (const e of state.entities) {
        if (!e.active) continue;
        if (e.kind === KIND_CORN) drawCorn(e);
        else if (e.kind === KIND_HAYSTACK) drawHaystack(e, state.turkey.hidden);
        else if (e.kind === KIND_RELIC) drawRelic(e);
        else if (e.kind === KIND_OBSTACLE) drawObstacle(e);
      }
      drawFarmer(state.farmer, state.distance);
      // On the title screen the decorative turkey bursting out of the frame is the
      // turkey; the attract-mode one stays out of the way so the judge sees one bird.
      if (screen !== SCREEN_TITLE) drawTurkey(state.turkey, state.distance);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(state, best);
      else if (screen === SCREEN_ESCAPED) drawEscaped(state, best);
      drawGrain(state.distance);
    },
  };
}
