(function () {
  window.COLOR_THEMES = {
    green: { main: "#2ecc71", dark: "#1b8a4b", light: "#8af5b7", name: "Emerald" },
    amber: { main: "#f39c12", dark: "#b56d04", light: "#ffd98a", name: "Amber" },
    blue:  { main: "#3498db", dark: "#1b6191", light: "#9bd7ff", name: "Cobalt" }
  };

  window.LEVELS = [
    {
      name: "Canopy Glade",
      theme: "forest",
      skyTop: "#13322f",
      skyBottom: "#2b6b59",
      width: 2400,
      height: 700,
      timeLimit: 120,
      spawn: { x: 90, y: 470 },
      goal: { x: 2220, y: 310 },
      hints: [
        { x: 160, y: 410, text: "A / D: MOVE   W: JUMP" },
        { x: 400, y: 345, text: "R / F: ROTATE SCREW" },
        { x: 675, y: 405, text: "1 / 2 / 3: SHIFT COLOR" },
        { x: 1165, y: 365, text: "FILL CISTERN +200" }
      ],
      platforms: [
        { x: 0, y: 540, w: 520, h: 160, color: "stone" },
        { x: 580, y: 480, w: 190, h: 26, color: "green", style: "vine" },
        { x: 830, y: 420, w: 220, h: 26, color: "amber", style: "wood" },
        { x: 1110, y: 480, w: 320, h: 220, color: "stone" },
        { x: 1490, y: 420, w: 170, h: 26, color: "green", style: "vine", unstable: true },
        { x: 1720, y: 360, w: 190, h: 26, color: "amber", style: "wood" },
        { x: 1970, y: 400, w: 430, h: 300, color: "stone" },
        // Decorative upper ledge with bonus bugs
        { x: 270, y: 410, w: 150, h: 22, color: "green", style: "vine" },
        { x: 1210, y: 340, w: 150, h: 22, color: "amber", style: "wood" }
      ],
      camoZones: [
        { x: 1170, y: 410, w: 140, h: 70, color: "green" }
      ],
      checkpoints: [
        { x: 1160, y: 480 }
      ],
      bugs: [
        { x: 345, y: 370 },
        { x: 675, y: 435 },
        { x: 940, y: 375 },
        { x: 1285, y: 295 },
        { x: 1575, y: 375 },
        { x: 1815, y: 315 },
        { x: 2080, y: 350 }
      ],
      waterParcels: [
        { x: 230, y: 500 },
        { x: 1230, y: 440 }
      ],
      mechanisms: [
        { x: 400, y: 520, endX: 520, endY: 410, radius: 20, spinSpeed: 3.2 }
      ],
      cisterns: [
        { x: 1125, y: 438, w: 84, h: 42, capacity: 2 }
      ],
      predatorEyes: [
        { x: 940, y: 392, color: "amber", range: 115 },
        { x: 1800, y: 332, color: "green", range: 120 }
      ],
      enemies: [
        { type: "beetle", x: 340, y: 516, minX: 220, maxX: 480, speed: 65 },
        { type: "beetle", x: 1290, y: 456, minX: 1140, maxX: 1400, speed: 75 },
        { type: "wasp", x: 1620, y: 310, minX: 1480, maxX: 1820, speed: 85 }
      ]
    },
    {
      name: "Crystal Caverns",
      theme: "cavern",
      skyTop: "#101b33",
      skyBottom: "#1e4163",
      width: 2650,
      height: 700,
      timeLimit: 75,
      spawn: { x: 90, y: 470 },
      goal: { x: 2470, y: 260 },
      hints: [
        { x: 570, y: 410, text: "SPLIT PATHS • WATCH FOR COLLAPSING TILES" },
        { x: 1340, y: 365, text: "DUAL CISTERNS • FILL BOTH!" }
      ],
      platforms: [
        { x: 0, y: 540, w: 420, h: 160, color: "stone" },
        // Split lower & upper paths
        { x: 480, y: 480, w: 180, h: 26, color: "blue", style: "wood" },
        { x: 720, y: 410, w: 180, h: 26, color: "green", style: "vine", unstable: true },
        { x: 960, y: 350, w: 180, h: 26, color: "amber", style: "wood" },
        { x: 720, y: 530, w: 220, h: 26, color: "blue", style: "vine" },
        { x: 1200, y: 470, w: 300, h: 230, color: "stone" },
        { x: 1560, y: 410, w: 190, h: 26, color: "blue", move: { axis: "y", amp: 55, speed: 1.4 } },
        { x: 1820, y: 340, w: 180, h: 26, color: "amber", style: "wood", unstable: true },
        { x: 2060, y: 300, w: 180, h: 26, color: "blue", style: "vine" },
        { x: 2290, y: 350, w: 360, h: 350, color: "stone" }
      ],
      waterParcels: [
        { x: 260, y: 500 },
        { x: 1320, y: 430 }
      ],
      mechanisms: [
        { x: 380, y: 520, endX: 500, endY: 415, radius: 20, spinSpeed: 3.6 },
        { x: 1410, y: 455, endX: 1525, endY: 350, radius: 20, spinSpeed: 3.6 }
      ],
      cisterns: [
        { x: 1220, y: 428, w: 80, h: 42, capacity: 1 },
        { x: 2310, y: 308, w: 80, h: 42, capacity: 1 }
      ],
      predatorEyes: [
        { x: 1050, y: 320, color: "blue", range: 120 },
        { x: 1910, y: 310, color: "amber", range: 125 }
      ],
      camoZones: [
        { x: 1280, y: 400, w: 130, h: 70, color: "blue" }
      ],
      checkpoints: [
        { x: 1245, y: 470 }
      ],
      bugs: [
        { x: 570, y: 435 },
        { x: 810, y: 365 },
        { x: 1050, y: 305 },
        { x: 1350, y: 415 },
        { x: 1655, y: 320 },
        { x: 1910, y: 295 },
        { x: 2150, y: 255 },
        { x: 2380, y: 305 }
      ],
      enemies: [
        { type: "beetle", x: 300, y: 516, minX: 180, maxX: 390, speed: 75 },
        { type: "wasp", x: 860, y: 290, minX: 700, maxX: 1060, speed: 95 },
        { type: "beetle", x: 1370, y: 446, minX: 1220, maxX: 1470, speed: 85 },
        { type: "wasp", x: 1920, y: 240, minX: 1790, maxX: 2180, speed: 105 }
      ]
    },
    {
      name: "Sunlit Ruins",
      theme: "ruins",
      skyTop: "#2f2238",
      skyBottom: "#8a5a44",
      width: 2800,
      height: 700,
      spawn: { x: 90, y: 470 },
      goal: { x: 2620, y: 220 },
      platforms: [
        { x: 0, y: 540, w: 380, h: 160, color: "stone" },
        { x: 450, y: 470, w: 170, h: 26, color: "amber" },
        { x: 690, y: 400, w: 170, h: 26, color: "blue", move: { axis: "x", amp: 60, speed: 1.3 } },
        { x: 980, y: 340, w: 170, h: 26, color: "green" },
        { x: 1230, y: 460, w: 340, h: 240, color: "stone" },
        { x: 1630, y: 390, w: 160, h: 26, color: "amber", move: { axis: "y", amp: 65, speed: 1.6 } },
        { x: 1860, y: 310, w: 160, h: 26, color: "blue" },
        { x: 2090, y: 250, w: 160, h: 26, color: "green" },
        { x: 2320, y: 310, w: 480, h: 390, color: "stone" }
      ],
      camoZones: [
        { x: 1320, y: 390, w: 150, h: 70, color: "amber" }
      ],
      checkpoints: [
        { x: 1270, y: 460 }
      ],
      bugs: [
        { x: 535, y: 420 },
        { x: 775, y: 340 },
        { x: 1065, y: 295 },
        { x: 1400, y: 400 },
        { x: 1710, y: 300 },
        { x: 1940, y: 260 },
        { x: 2170, y: 200 },
        { x: 2430, y: 260 },
        { x: 2520, y: 220 }
      ],
      enemies: [
        { type: "beetle", x: 260, y: 516, minX: 170, maxX: 350, speed: 85 },
        { type: "wasp", x: 640, y: 300, minX: 460, maxX: 840, speed: 105 },
        { type: "beetle", x: 1380, y: 436, minX: 1250, maxX: 1540, speed: 95 },
        { type: "wasp", x: 1880, y: 220, minX: 1680, maxX: 2140, speed: 115 },
        { type: "beetle", x: 2450, y: 286, minX: 2340, maxX: 2580, speed: 90 }
      ]
    }
  ];
})();
