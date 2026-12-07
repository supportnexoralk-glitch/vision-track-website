import sharp from 'sharp'
import fs from 'fs'

const W = 960
const H = 540

const scenes = [
  {
    file: 'sol-gps.jpg',
    title: 'GPS',
    bg: ['#0b1220', '#134e4a'],
    accent: '#2dd4bf',
    art: `
      <rect x="60" y="80" width="520" height="320" rx="24" fill="#111827" stroke="#334155" stroke-width="3"/>
      <path d="M100 340 C180 260 240 300 320 220 S460 180 520 240" fill="none" stroke="#8b6cf0" stroke-width="4" stroke-dasharray="10 8"/>
      <circle cx="320" cy="220" r="10" fill="#2dd4bf"/>
      <circle cx="200" cy="300" r="8" fill="#8b6cf0"/>
      <circle cx="480" cy="210" r="8" fill="#f59e0b"/>
      <rect x="620" y="120" width="260" height="160" rx="18" fill="#0f172a" stroke="#475569"/>
      <path d="M650 230 C700 180 740 220 820 170" fill="none" stroke="#67e8f9" stroke-width="3"/>
      <text x="640" y="150" fill="#94a3b8" font-family="Arial" font-size="18">Live map</text>
    `,
  },
  {
    file: 'sol-fleet.jpg',
    title: 'Fleet',
    bg: ['#111827', '#1e3a5f'],
    accent: '#38bdf8',
    art: `
      <g transform="translate(80 280)">
        <rect x="0" y="20" width="140" height="55" rx="8" fill="#e2e8f0"/>
        <rect x="110" y="0" width="70" height="75" rx="8" fill="#cbd5e1"/>
        <circle cx="35" cy="80" r="14" fill="#0f172a"/><circle cx="115" cy="80" r="14" fill="#0f172a"/>
      </g>
      <g transform="translate(290 250)">
        <rect x="0" y="30" width="160" height="60" rx="8" fill="#f8fafc"/>
        <rect x="130" y="5" width="80" height="85" rx="8" fill="#94a3b8"/>
        <circle cx="40" cy="95" r="15" fill="#0f172a"/><circle cx="140" cy="95" r="15" fill="#0f172a"/>
      </g>
      <g transform="translate(560 270)">
        <rect x="20" y="35" width="90" height="40" rx="10" fill="#e2e8f0"/>
        <circle cx="40" cy="85" r="14" fill="#0f172a"/><circle cx="95" cy="85" r="14" fill="#0f172a"/>
      </g>
      <rect x="700" y="90" width="200" height="240" rx="16" fill="#0b1220" stroke="#8b6cf0" stroke-width="2"/>
      <rect x="720" y="120" width="160" height="18" rx="4" fill="#334155"/>
      <rect x="720" y="155" width="120" height="18" rx="4" fill="#1e293b"/>
      <rect x="720" y="200" width="40" height="90" rx="4" fill="#8b6cf0"/>
      <rect x="775" y="230" width="40" height="60" rx="4" fill="#38bdf8"/>
      <rect x="830" y="215" width="40" height="75" rx="4" fill="#2dd4bf"/>
    `,
  },
  {
    file: 'sol-fuel.jpg',
    title: 'Fuel',
    bg: ['#1a1030', '#0f766e'],
    accent: '#fbbf24',
    art: `
      <rect x="120" y="140" width="280" height="260" rx="20" fill="#334155"/>
      <rect x="160" y="100" width="200" height="50" rx="10" fill="#475569"/>
      <rect x="200" y="180" width="40" height="160" rx="8" fill="#0f172a"/>
      <rect x="200" y="250" width="40" height="90" rx="8" fill="#f59e0b"/>
      <path d="M480 360 C520 280 560 300 600 220 S680 160 760 180" fill="none" stroke="#fbbf24" stroke-width="5"/>
      <circle cx="600" cy="220" r="12" fill="#f59e0b"/>
      <text x="500" y="140" fill="#fde68a" font-family="Arial" font-size="22" font-weight="700">Fuel trend</text>
      <rect x="500" y="160" width="320" height="140" rx="16" fill="rgba(15,23,42,0.7)" stroke="#f59e0b"/>
      <path d="M530 260 L580 230 L640 250 L700 190 L780 210" fill="none" stroke="#fbbf24" stroke-width="3"/>
    `,
  },
  {
    file: 'sol-temp.jpg',
    title: 'Temp',
    bg: ['#082f49', '#164e63'],
    accent: '#67e8f9',
    art: `
      <rect x="90" y="100" width="380" height="300" rx="18" fill="#e0f2fe" opacity="0.15"/>
      <rect x="130" y="140" width="90" height="70" rx="8" fill="#bae6fd" opacity="0.35"/>
      <rect x="250" y="140" width="90" height="70" rx="8" fill="#7dd3fc" opacity="0.3"/>
      <rect x="370" y="140" width="60" height="70" rx="8" fill="#38bdf8" opacity="0.25"/>
      <rect x="130" y="240" width="300" height="90" rx="10" fill="#0ea5e9" opacity="0.2"/>
      <g transform="translate(620 130)">
        <rect x="20" y="0" width="36" height="160" rx="18" fill="#0f172a" stroke="#67e8f9" stroke-width="3"/>
        <rect x="28" y="70" width="20" height="75" rx="10" fill="#22d3ee"/>
        <circle cx="38" cy="170" r="28" fill="#22d3ee"/>
      </g>
      <path d="M560 360 C600 300 650 320 700 260 S780 220 860 240" fill="none" stroke="#67e8f9" stroke-width="4"/>
      <text x="560" y="120" fill="#a5f3fc" font-family="Arial" font-size="20">Cold chain</text>
    `,
  },
  {
    file: 'sol-video.jpg',
    title: 'DMS',
    bg: ['#1e1b4b', '#312e81'],
    accent: '#c4b5fd',
    art: `
      <ellipse cx="360" cy="260" rx="160" ry="190" fill="#334155"/>
      <circle cx="360" cy="180" r="70" fill="#94a3b8"/>
      <rect x="250" y="140" width="220" height="160" rx="12" fill="none" stroke="#a78bfa" stroke-width="3" stroke-dasharray="8 6"/>
      <circle cx="330" cy="170" r="6" fill="#22d3ee"/><circle cx="390" cy="170" r="6" fill="#22d3ee"/>
      <rect x="620" y="120" width="240" height="140" rx="14" fill="#0f172a" stroke="#8b6cf0"/>
      <rect x="640" y="145" width="90" height="55" rx="6" fill="#1e293b"/>
      <rect x="750" y="145" width="90" height="55" rx="6" fill="#1e293b"/>
      <path d="M700 280 l20 -40 20 40" fill="none" stroke="#f87171" stroke-width="4"/>
      <text x="640" y="320" fill="#c4b5fd" font-family="Arial" font-size="18">Driver monitor</text>
    `,
  },
  {
    file: 'sol-rfid.jpg',
    title: 'RFID',
    bg: ['#0f172a', '#3730a3'],
    accent: '#818cf8',
    art: `
      <rect x="180" y="160" width="220" height="220" rx="16" fill="#1e293b" stroke="#6366f1" stroke-width="3"/>
      <rect x="220" y="210" width="140" height="90" rx="10" fill="#312e81"/>
      <circle cx="290" cy="255" r="22" fill="#a5b4fc"/>
      <rect x="520" y="200" width="160" height="100" rx="12" fill="#e2e8f0"/>
      <rect x="545" y="225" width="110" height="14" rx="4" fill="#64748b"/>
      <rect x="545" y="250" width="80" height="14" rx="4" fill="#94a3b8"/>
      <path d="M450 250 C480 220 500 280 530 250" fill="none" stroke="#818cf8" stroke-width="3"/>
      <circle cx="740" cy="180" r="50" fill="none" stroke="#818cf8" stroke-width="3" opacity="0.5"/>
      <circle cx="740" cy="180" r="30" fill="none" stroke="#a5b4fc" stroke-width="3" opacity="0.7"/>
      <circle cx="740" cy="180" r="12" fill="#c7d2fe"/>
      <text x="680" y="280" fill="#c7d2fe" font-family="Arial" font-size="18">Verified</text>
    `,
  },
  {
    file: 'sol-sensor.jpg',
    title: 'Sensors',
    bg: ['#042f2e', '#134e4a'],
    accent: '#5eead4',
    art: `
      <rect x="100" y="150" width="420" height="220" rx="18" fill="#115e59"/>
      <rect x="140" y="190" width="100" height="60" rx="10" fill="#0f766e"/>
      <rect x="270" y="190" width="100" height="60" rx="10" fill="#0d9488"/>
      <rect x="400" y="190" width="80" height="60" rx="10" fill="#14b8a6"/>
      <g font-family="Arial" font-size="16" fill="#ccfbf1">
        <text x="155" y="225">Door</text>
        <text x="285" y="225">Weight</text>
        <text x="415" y="225">Humid</text>
      </g>
      <circle cx="700" cy="200" r="70" fill="none" stroke="#5eead4" stroke-width="4"/>
      <circle cx="700" cy="200" r="40" fill="none" stroke="#2dd4bf" stroke-width="3"/>
      <circle cx="700" cy="200" r="12" fill="#99f6e4"/>
      <path d="M700 270 V340 M670 310 H730" stroke="#5eead4" stroke-width="3"/>
    `,
  },
  {
    file: 'sol-school.jpg',
    title: 'School',
    bg: ['#422006', '#854d0e'],
    accent: '#facc15',
    art: `
      <rect x="80" y="180" width="360" height="180" rx="20" fill="#facc15"/>
      <rect x="110" y="210" width="70" height="50" rx="6" fill="#0f172a" opacity="0.35"/>
      <rect x="210" y="210" width="70" height="50" rx="6" fill="#0f172a" opacity="0.35"/>
      <rect x="310" y="210" width="70" height="50" rx="6" fill="#0f172a" opacity="0.35"/>
      <circle cx="150" cy="370" r="28" fill="#1e293b"/><circle cx="350" cy="370" r="28" fill="#1e293b"/>
      <rect x="560" y="120" width="220" height="360" rx="28" fill="#0f172a" stroke="#fbbf24" stroke-width="4"/>
      <rect x="585" y="160" width="170" height="220" rx="12" fill="#14532d"/>
      <circle cx="670" cy="270" r="12" fill="#facc15"/>
      <path d="M610 320 C640 280 700 300 730 260" fill="none" stroke="#fde047" stroke-width="3"/>
    `,
  },
  {
    file: 'sol-maintain.jpg',
    title: 'Service',
    bg: ['#1c1917', '#44403c'],
    accent: '#fb923c',
    art: `
      <path d="M220 140 l40 40 -80 80 -40 -40 z" fill="#fb923c"/>
      <circle cx="250" cy="170" r="18" fill="none" stroke="#fdba74" stroke-width="8"/>
      <rect x="420" y="120" width="420" height="280" rx="18" fill="#0f172a" stroke="#fb923c"/>
      <text x="450" y="170" fill="#fdba74" font-family="Arial" font-size="22" font-weight="700">Service schedule</text>
      <rect x="450" y="200" width="360" height="36" rx="8" fill="#1e293b"/>
      <rect x="450" y="250" width="360" height="36" rx="8" fill="#1e293b"/>
      <rect x="450" y="300" width="360" height="36" rx="8" fill="#292524"/>
      <rect x="460" y="208" width="80" height="20" rx="4" fill="#ea580c"/>
      <rect x="460" y="258" width="80" height="20" rx="4" fill="#f59e0b"/>
      <rect x="460" y="308" width="80" height="20" rx="4" fill="#64748b"/>
    `,
  },
  {
    file: 'sol-asset.jpg',
    title: 'Assets',
    bg: ['#0c4a6e', '#075985'],
    accent: '#7dd3fc',
    art: `
      <rect x="100" y="220" width="160" height="120" rx="6" fill="#0369a1"/>
      <rect x="280" y="180" width="160" height="160" rx="6" fill="#0284c7"/>
      <rect x="460" y="200" width="160" height="140" rx="6" fill="#0ea5e9"/>
      <circle cx="180" cy="200" r="10" fill="#f472b6"/>
      <circle cx="360" cy="160" r="10" fill="#a78bfa"/>
      <circle cx="540" cy="180" r="10" fill="#2dd4bf"/>
      <path d="M180 200 L360 160 L540 180" fill="none" stroke="#e0f2fe" stroke-width="2" stroke-dasharray="6 6"/>
      <rect x="680" y="120" width="200" height="260" rx="16" fill="#082f49" stroke="#38bdf8"/>
      <text x="705" y="170" fill="#bae6fd" font-family="Arial" font-size="18">Trailers</text>
      <rect x="705" y="200" width="150" height="24" rx="6" fill="#0369a1"/>
      <rect x="705" y="240" width="150" height="24" rx="6" fill="#0369a1"/>
      <rect x="705" y="280" width="150" height="24" rx="6" fill="#0369a1"/>
    `,
  },
  {
    file: 'sol-workforce.jpg',
    title: 'Field',
    bg: ['#14532d', '#166534'],
    accent: '#86efac',
    art: `
      <circle cx="280" cy="200" r="70" fill="#86efac"/>
      <rect x="230" y="270" width="100" height="140" rx="20" fill="#4ade80"/>
      <rect x="500" y="120" width="280" height="320" rx="24" fill="#052e16" stroke="#86efac" stroke-width="3"/>
      <text x="530" y="180" fill="#bbf7d0" font-family="Arial" font-size="20">Assignments</text>
      <rect x="530" y="210" width="220" height="40" rx="8" fill="#14532d"/>
      <rect x="530" y="270" width="220" height="40" rx="8" fill="#166534"/>
      <rect x="530" y="330" width="220" height="40" rx="8" fill="#15803d"/>
      <circle cx="560" cy="230" r="8" fill="#4ade80"/>
      <circle cx="560" cy="290" r="8" fill="#facc15"/>
      <circle cx="560" cy="350" r="8" fill="#38bdf8"/>
    `,
  },
  {
    file: 'sol-ev.jpg',
    title: 'EV',
    bg: ['#052e16', '#0e7490'],
    accent: '#4ade80',
    art: `
      <rect x="80" y="240" width="280" height="100" rx="30" fill="#e2e8f0"/>
      <rect x="300" y="210" width="90" height="80" rx="16" fill="#94a3b8"/>
      <circle cx="140" cy="350" r="28" fill="#0f172a"/><circle cx="300" cy="350" r="28" fill="#0f172a"/>
      <rect x="430" y="160" width="40" height="180" rx="8" fill="#334155"/>
      <rect x="420" y="140" width="60" height="30" rx="6" fill="#22c55e"/>
      <path d="M450 200 L470 240 L440 240 L465 300" fill="none" stroke="#4ade80" stroke-width="5"/>
      <rect x="560" y="120" width="300" height="280" rx="18" fill="#022c22" stroke="#4ade80"/>
      <text x="590" y="170" fill="#86efac" font-family="Arial" font-size="20">Battery 84%</text>
      <rect x="590" y="200" width="240" height="24" rx="8" fill="#14532d"/>
      <rect x="590" y="200" width="200" height="24" rx="8" fill="#22c55e"/>
      <rect x="590" y="260" width="100" height="80" rx="10" fill="#164e63"/>
      <rect x="710" y="260" width="100" height="80" rx="10" fill="#0e7490"/>
    `,
  },
  {
    file: 'sol-sos.jpg',
    title: 'SOS',
    bg: ['#450a0a', '#7f1d1d'],
    accent: '#f87171',
    art: `
      <circle cx="320" cy="250" r="120" fill="#991b1b" opacity="0.5"/>
      <circle cx="320" cy="250" r="80" fill="#dc2626" opacity="0.55"/>
      <circle cx="320" cy="250" r="45" fill="#ef4444"/>
      <text x="285" y="262" fill="#fff" font-family="Arial" font-size="28" font-weight="800">SOS</text>
      <rect x="560" y="140" width="280" height="240" rx="16" fill="#1c1917" stroke="#f87171"/>
      <text x="590" y="190" fill="#fecaca" font-family="Arial" font-size="20">Panic alert</text>
      <circle cx="620" cy="250" r="14" fill="#ef4444"/>
      <text x="650" y="257" fill="#fee2e2" font-family="Arial" font-size="18">Live location shared</text>
      <path d="M590 310 C640 280 700 320 780 290" fill="none" stroke="#fca5a5" stroke-width="3"/>
    `,
  },
  {
    file: 'sol-generator.jpg',
    title: 'Generator',
    bg: ['#1e293b', '#334155'],
    accent: '#fde047',
    art: `
      <rect x="100" y="180" width="320" height="200" rx="16" fill="#475569"/>
      <rect x="140" y="220" width="100" height="80" rx="8" fill="#1e293b"/>
      <rect x="270" y="220" width="100" height="80" rx="8" fill="#0f172a"/>
      <circle cx="190" cy="260" r="18" fill="#facc15"/>
      <path d="M180 250 l20 20 -10 0 10 15 -20 -20 10 0 z" fill="#fef08a"/>
      <rect x="520" y="120" width="320" height="280" rx="16" fill="#020617" stroke="#facc15"/>
      <text x="550" y="170" fill="#fde047" font-family="Arial" font-size="20">Runtime hours</text>
      <text x="550" y="230" fill="#f8fafc" font-family="Arial" font-size="42" font-weight="800">1,248</text>
      <rect x="550" y="270" width="260" height="16" rx="8" fill="#334155"/>
      <rect x="550" y="270" width="180" height="16" rx="8" fill="#eab308"/>
      <text x="550" y="330" fill="#cbd5e1" font-family="Arial" font-size="16">Fuel 62% · Online</text>
    `,
  },
  {
    file: 'sol-cold.jpg',
    title: 'Cold room',
    bg: ['#0c4a6e', '#155e75'],
    accent: '#a5f3fc',
    art: `
      <rect x="80" y="100" width="420" height="320" rx="12" fill="#164e63"/>
      <rect x="120" y="140" width="140" height="240" rx="8" fill="#083344"/>
      <rect x="290" y="140" width="140" height="240" rx="8" fill="#0e7490"/>
      <path d="M160 180 h60 M160 220 h60 M160 260 h60" stroke="#67e8f9" stroke-width="3" opacity="0.5"/>
      <path d="M330 180 h60 M330 220 h60 M330 260 h60" stroke="#a5f3fc" stroke-width="3" opacity="0.45"/>
      <g transform="translate(600 140)">
        <text x="0" y="0" fill="#a5f3fc" font-family="Arial" font-size="20">Humidity 48%</text>
        <text x="0" y="50" fill="#67e8f9" font-family="Arial" font-size="36" font-weight="700">-18°C</text>
        <rect x="0" y="90" width="240" height="140" rx="14" fill="#082f49" stroke="#22d3ee"/>
        <path d="M30 180 C70 140 110 190 150 150 S210 130 230 160" fill="none" stroke="#67e8f9" stroke-width="3"/>
      </g>
    `,
  },
  {
    file: 'sol-taxi.jpg',
    title: 'Taxi',
    bg: ['#312e81', '#1e1b4b'],
    accent: '#c4b5fd',
    art: `
      <rect x="120" y="260" width="220" height="70" rx="20" fill="#f8fafc"/>
      <rect x="160" y="230" width="90" height="40" rx="10" fill="#e2e8f0"/>
      <rect x="200" y="210" width="50" height="20" rx="4" fill="#facc15"/>
      <circle cx="170" cy="340" r="20" fill="#0f172a"/><circle cx="290" cy="340" r="20" fill="#0f172a"/>
      <rect x="480" y="100" width="360" height="320" rx="18" fill="#0f172a" stroke="#a78bfa"/>
      <circle cx="660" cy="240" r="90" fill="#1e1b4b"/>
      <circle cx="620" cy="220" r="10" fill="#c4b5fd"/>
      <circle cx="700" cy="260" r="10" fill="#38bdf8"/>
      <circle cx="660" cy="290" r="10" fill="#f472b6"/>
      <path d="M620 220 L660 290 L700 260" fill="none" stroke="#818cf8" stroke-width="3"/>
      <text x="520" y="140" fill="#ddd6fe" font-family="Arial" font-size="20">Dispatch board</text>
    `,
  },
  {
    file: 'sol-moto.jpg',
    title: 'Moto',
    bg: ['#3b0764', '#6b21a8'],
    accent: '#e9d5ff',
    art: `
      <circle cx="260" cy="320" r="55" fill="none" stroke="#e9d5ff" stroke-width="10"/>
      <circle cx="420" cy="320" r="55" fill="none" stroke="#e9d5ff" stroke-width="10"/>
      <path d="M260 320 L340 220 L400 220 L420 320" fill="none" stroke="#d8b4fe" stroke-width="10" stroke-linejoin="round"/>
      <circle cx="340" cy="200" r="18" fill="#f5d0fe"/>
      <rect x="560" y="130" width="260" height="260" rx="20" fill="#2e1065" stroke="#c084fc"/>
      <text x="590" y="180" fill="#f3e8ff" font-family="Arial" font-size="20">Compact tracker</text>
      <circle cx="690" cy="260" r="50" fill="#581c87"/>
      <circle cx="690" cy="260" r="18" fill="#e9d5ff"/>
      <path d="M620 360 C660 320 720 340 760 300" fill="none" stroke="#f0abfc" stroke-width="3"/>
    `,
  },
  {
    file: 'sol-employee.jpg',
    title: 'Staff bus',
    bg: ['#1e3a8a', '#1d4ed8'],
    accent: '#93c5fd',
    art: `
      <rect x="70" y="170" width="400" height="170" rx="24" fill="#60a5fa"/>
      <rect x="110" y="200" width="60" height="45" rx="6" fill="#1e3a8a" opacity="0.4"/>
      <rect x="190" y="200" width="60" height="45" rx="6" fill="#1e3a8a" opacity="0.4"/>
      <rect x="270" y="200" width="60" height="45" rx="6" fill="#1e3a8a" opacity="0.4"/>
      <rect x="350" y="200" width="60" height="45" rx="6" fill="#1e3a8a" opacity="0.4"/>
      <circle cx="140" cy="360" r="26" fill="#0f172a"/><circle cx="380" cy="360" r="26" fill="#0f172a"/>
      <rect x="560" y="110" width="280" height="320" rx="20" fill="#172554" stroke="#93c5fd"/>
      <text x="590" y="160" fill="#bfdbfe" font-family="Arial" font-size="20">Staff routes</text>
      <rect x="590" y="190" width="220" height="50" rx="10" fill="#1e40af"/>
      <rect x="590" y="260" width="220" height="50" rx="10" fill="#1d4ed8"/>
      <rect x="590" y="330" width="220" height="50" rx="10" fill="#2563eb"/>
    `,
  },
  {
    file: 'sol-public.jpg',
    title: 'Public',
    bg: ['#0f172a', '#1e293b'],
    accent: '#38bdf8',
    art: `
      <rect x="90" y="160" width="360" height="200" rx="20" fill="#38bdf8"/>
      <rect x="120" y="120" width="300" height="50" rx="10" fill="#0ea5e9"/>
      <rect x="140" y="200" width="70" height="50" rx="6" fill="#0c4a6e" opacity="0.45"/>
      <rect x="240" y="200" width="70" height="50" rx="6" fill="#0c4a6e" opacity="0.45"/>
      <rect x="340" y="200" width="70" height="50" rx="6" fill="#0c4a6e" opacity="0.45"/>
      <circle cx="170" cy="380" r="28" fill="#020617"/><circle cx="370" cy="380" r="28" fill="#020617"/>
      <rect x="520" y="100" width="360" height="320" rx="16" fill="#020617" stroke="#38bdf8"/>
      <text x="550" y="150" fill="#7dd3fc" font-family="Arial" font-size="20">Schedule adherence</text>
      <path d="M560 220 C620 180 680 250 740 200 S820 190 860 230" fill="none" stroke="#38bdf8" stroke-width="4"/>
      <rect x="560" y="280" width="280" height="18" rx="6" fill="#1e293b"/>
      <rect x="560" y="280" width="210" height="18" rx="6" fill="#0ea5e9"/>
      <text x="560" y="340" fill="#94a3b8" font-family="Arial" font-size="16">On-time 92%</text>
    `,
  },
  {
    file: 'sol-logistics.jpg',
    title: 'Logistics',
    bg: ['#111827', '#1f2937'],
    accent: '#a78bfa',
    art: `
      <g transform="translate(60 200)">
        <rect x="0" y="40" width="200" height="80" rx="10" fill="#e5e7eb"/>
        <rect x="160" y="10" width="100" height="110" rx="10" fill="#9ca3af"/>
        <circle cx="50" cy="130" r="22" fill="#111827"/><circle cx="180" cy="130" r="22" fill="#111827"/>
      </g>
      <path d="M360 300 C420 220 480 260 540 180 S650 140 740 160" fill="none" stroke="#a78bfa" stroke-width="4" stroke-dasharray="12 10"/>
      <circle cx="540" cy="180" r="12" fill="#2dd4bf"/>
      <circle cx="420" cy="250" r="10" fill="#8b6cf0"/>
      <circle cx="680" cy="150" r="10" fill="#f59e0b"/>
      <rect x="700" y="240" width="200" height="160" rx="14" fill="#0b1220" stroke="#8b6cf0"/>
      <text x="720" y="280" fill="#c4b5fd" font-family="Arial" font-size="18">Multi-leg</text>
      <text x="720" y="320" fill="#f8fafc" font-family="Arial" font-size="28" font-weight="700">ETA 2h</text>
    `,
  },
]

async function renderScene(scene) {
  if (!scene.file || !scene.art) return
  const [c1, c2] = scene.bg
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="70%" cy="30%" r="50%">
      <stop offset="0%" stop-color="${scene.accent}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${scene.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  ${scene.art}
</svg>`
  const out = `public/assets/sections/${scene.file}`
  await sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toFile(out)
  console.log('wrote', scene.file)
}

const unique = scenes.filter((s, i, arr) => s.file && arr.findIndex((x) => x.file === s.file) === i)
for (const scene of unique) {
  await renderScene(scene)
}
console.log('done', unique.length)
