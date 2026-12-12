const fs = require('fs');
const dir = 'D:/FunRun-UI-Concept/boards/screens';
if (!fs.existsSync(dir)) fs.mkdirSync(dir, {recursive: true});

// ── Icons ──────────────────────────────────────────────
const IC = {
  home: (a='#888',s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12l2-2v8h5v-6h4v6h5v-8l2 2"/></svg>`,
  explore: (a='#888',s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="3"/><path d="M12 2a8 8 0 0 0 0 20M2 10h4M18 10h4"/></svg>`,
  arena: (a='#888',s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 20V10l6-5 6 5v10M9 20v-6h6v6"/></svg>`,
  go: (a='#fff',s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="10,7 18,12 10,17"/></svg>`,
  crew: (a='#888',s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7" r="3"/><circle cx="3" cy="18" r="3"/><circle cx="17" cy="15" r="3"/><path d="M6 15a5 5 0 0 1 3-4M13 9c2 0 4 1.5 4 4a3 3 0 0 1-2.5 3"/></svg>`,
  you: (a='#888',s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-7 8-7s8 3 8 7"/></svg>`,
  bell: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a1.94 1.94 0 0 1-3.46 0"/></svg>`,
  back: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>`,
  route: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17c3-4 6 4 9-2s6-8 9 0"/></svg>`,
  trophy: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2M6 5h12v5a6 6 0 0 1-12 0V5z"/><path d="M12 15v3M8 21h8"/></svg>`,
  target: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
  users: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="10" r="3"/><path d="M3 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16.5 15a3.5 3.5 0 0 1 3-2 3.5 3.5 0 0 1 3 2"/></svg>`,
  location: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`,
  graph: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20V8l4 4 4-8 4 5 4-3 4 5"/></svg>`,
  clock: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`,
  camera: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  share: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>`,
  edit: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 4 21l.5-3.5L17 3z"/></svg>`,
  settings: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  chevron: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>`,
  pause: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="5" width="4" height="14" rx="1"/><rect x="15" y="5" width="4" height="14" rx="1"/></svg>`,
  stop: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>`,
  zap: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/></svg>`,
  logout: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>`,
  x: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  mapPin: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>`,
  heart: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
  flame: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1 3-2 5-2 8a4 4 0 0 0 8 0c0-3-3-5-2-8M12 22v-4"/></svg>`,
  filter: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 3H2l8 9.6V19l4 2v-8.4L22 3z"/></svg>`,
  star: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9"/></svg>`,
  message: (a,s=2)=>`<svg width="${s*24}" height="${s*24}" fill="none" stroke="${a}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
};

// ── Tokens ─────────────────────────────────────────────
const L = { bg:'#EEF1F5', bg2:'#E4E8EE', s:'rgba(255,255,255,0.62)', sh:'rgba(255,255,255,0.82)', s2:'rgba(255,255,255,0.45)', t1:'#1A1E2C', t2:'#5B6175', t3:'#8E94A6', acc:'#5B9FD6', accDk:'#3D7FB5', accS:'rgba(91,159,214,0.10)', accM:'rgba(91,159,214,0.20)', accG:'rgba(91,159,214,0.35)', line:'rgba(0,0,0,0.07)', ln2:'rgba(0,0,0,0.13)', map1:'#CDD5E5', map2:'#E2E8F2', mapDot:'#5B9FD6', photoBg:'linear-gradient(135deg,#dde4ef,#c8d4e6,#b8c8dc,#d0dae8)', ok:'#34C759', warn:'#FF9500', danger:'#FF3B30', isL:true };
const D = { bg:'#42475A', bgd:'#383C4E', bg2:'#2E3244', bg3:'#252837', s:'rgba(62,67,82,0.68)', sh:'rgba(72,77,92,0.82)', s2:'rgba(52,56,70,0.55)', t1:'#F1F3F7', t2:'#B0B5C2', t3:'#737990', acc:'#C8D0DC', accDk:'#9AA4B6', accS:'rgba(200,208,220,0.08)', accM:'rgba(200,208,220,0.16)', accG:'rgba(200,208,220,0.25)', line:'rgba(255,255,255,0.07)', ln2:'rgba(255,255,255,0.12)', map1:'#3E4358', map2:'#2E3344', mapDot:'#C8D0DC', photoBg:'linear-gradient(135deg,#4a4f62,#3e4356,#353a4c,#42475a)', ok:'#30D158', warn:'#FF9F0A', danger:'#FF453A', isL:false };

function glass(c, level=0) {
  const bgs = ['rgba(255,255,255,0.10)','rgba(255,255,255,0.07)','rgba(255,255,255,0.04)'];
  const blurs = [10,18,28];
  return `background:${bgs[level]};backdrop-filter:blur(${blurs[level]}px) saturate(1.2);-webkit-backdrop-filter:blur(${blurs[level]}px) saturate(1.2);border:1px solid ${c.line};`;
}
function ie(c){ return `box-shadow:inset 0 1px 0 ${c.accG},inset 0 -1px 0 ${c.line},0 0 16px ${c.accS};`; }
function sb(c){ return `display:flex;justify-content:space-between;align-items:center;padding:14px 28px 8px;font-size:13px;font-weight:600;color:${c.t1};background:${c.isL?'rgba(238,241,245,0.85)':'rgba(66,71,90,0.85)'};backdrop-filter:blur(20px);position:sticky;top:0;z-index:100;border-bottom:1px solid ${c.line};`; }
function dock(c, active) {
  const items = [['home','Home'],['explore','Explore'],['arena','Arena'],['go','GO'],['crew','Crew'],['you','You']];
  return `<div style="position:absolute;bottom:0;left:0;right:0;height:88px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:16px;gap:2px;${glass(c,1)}border-bottom:none;border-left:none;border-right:none;border-radius:20px 20px 0 0;z-index:50;">
    ${items.map(it=>{const a=it[0]===active;return`<div style="display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 10px;border-radius:12px;background:${a?'rgba(255,255,255,0.14)':'transparent'};cursor:pointer;"><div style="width:24px;height:24px;display:flex;align-items:center;justify-content:center;">${IC[it[0]](a?'#fff':'#777',1.6)}</div><span style="font-size:9px;font-weight:600;color:${a?'#fff':'#777'};">${it[1]}</span></div>`;}).join('')}
  </div>`;
}

function saveScreen(name, html) {
  fs.writeFileSync(`${dir}/${name}.html`, html, 'utf-8');
}

// ── Screen 01: Welcome ────────────────────────────────
const welcome = (c) => `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
  <div style="${sb(c)}"><span>9:41</span><div style="position:absolute;left:50%;transform:translateX(-50%);width:126px;height:34px;background:#1A1E2C;border-radius:20px;"></div><div style="display:flex;gap:6px;"><div style="width:18px;height:10px;border:1.5px solid ${c.t1};border-radius:2px;position:relative;overflow:hidden;"><div style="position:absolute;right:1px;top:1px;bottom:1px;width:70%;background:${c.t1};border-radius:1px;"></div></div><svg width="14" height="12" viewBox="0 0 14 12" fill="${c.t1}"><rect x="0" y="5" width="3" height="7" rx="0.5"/><rect x="4" y="4" width="3" height="8" rx="0.5"/><rect x="8" y="1" width="3" height="11" rx="0.5"/><rect x="12" y="3" width="2" height="9" rx="0.5"/></svg></div></div>
  <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 30px;gap:24px;">
    <div style="width:110px;height:110px;border-radius:50%;background:${c.photoBg};display:flex;align-items:center;justify-content:center;box-shadow:0 0 60px ${c.accG};">${IC.zap(c.acc,3.2)}</div>
    <div style="text-align:center;"><h1 style="font-family:'Space Grotesk',sans-serif;font-size:36px;font-weight:700;color:${c.t1};letter-spacing:-0.5px;">FunRun</h1><p style="color:${c.t2};font-size:15px;margin-top:6px;line-height:1.5;">Run. Walk. Track.<br>Every step counts.</p></div>
    <div style="display:flex;flex-direction:column;gap:12px;width:100%;margin-top:16px;">
      <button style="width:100%;padding:16px;border-radius:16px;background:${c.acc};color:${c.isL?'#fff':'#1A1E2C'};font-size:16px;font-weight:700;border:none;cursor:pointer;font-family:inherit;">Get Started</button>
      <button style="width:100%;padding:16px;border-radius:16px;background:${c.s};color:${c.t1};font-size:16px;font-weight:600;border:1px solid ${c.line};backdrop-filter:blur(12px);cursor:pointer;font-family:inherit;">Continue as Guest</button>
    </div>
    <p style="color:${c.t3};font-size:12px;margin-top:8px;">Already have an account? <span style="color:${c.acc};font-weight:600;">Sign in</span></p>
  </div>
</div>`;

// ── Screen 02: Home ───────────────────────────────────
const home = (c) => `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
  <div style="${sb(c)}"><span>9:41</span><div style="position:absolute;left:50%;transform:translateX(-50%);width:126px;height:34px;background:#1A1E2C;border-radius:20px;"></div><div style="display:flex;gap:6px;"><div style="width:18px;height:10px;border:1.5px solid ${c.t1};border-radius:2px;position:relative;overflow:hidden;"><div style="position:absolute;right:1px;top:1px;bottom:1px;width:70%;background:${c.t1};border-radius:1px;"></div></div><svg width="14" height="12" viewBox="0 0 14 12" fill="${c.t1}"><rect x="0" y="5" width="3" height="7" rx="0.5"/><rect x="4" y="4" width="3" height="8" rx="0.5"/><rect x="8" y="1" width="3" height="11" rx="0.5"/><rect x="12" y="3" width="2" height="9" rx="0.5"/></svg></div></div>
  <div style="flex:1;overflow-y:auto;display:flex;flex-direction:column;padding-bottom:100px;">
    <!-- Hero -->
    <div style="height:190px;background:${c.photoBg};display:flex;align-items:flex-end;padding:20px;position:relative;overflow:hidden;">
      <div style="position:absolute;inset:0;background:${c.isL?'linear-gradient(transparent 35%,rgba(26,30,44,0.55))':'linear-gradient(transparent 35%,rgba(0,0,0,0.5))'};"></div>
      <div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:flex-end;width:100%;">
        <div><p style="color:rgba(255,255,255,0.7);font-size:13px;font-weight:500;">Good morning, Yash</p><p style="color:#fff;font-size:22px;font-weight:700;">Ready to run?</p></div>
        <div style="width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,0.18);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,0.18);">${IC.bell('rgba(255,255,255,0.8)',1.7)}</div>
      </div>
    </div>
    <!-- GO Button -->
    <div style="display:flex;justify-content:center;margin-top:-32px;position:relative;z-index:5;">
      <div style="width:128px;height:128px;border-radius:50%;background:${c.acc};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;box-shadow:0 8px 32px ${c.accG},0 0 60px ${c.accS};cursor:pointer;${ie(c)}">${IC.go(c.t1,3.2)}<span style="color:${c.t1};font-size:12px;font-weight:700;letter-spacing:1.5px;">GO</span></div>
    </div>
    <!-- Stats -->
    <div style="display:flex;gap:10px;padding:18px 20px;justify-content:center;">
      ${[['24.5','km',true],['3:42','time',false],['5','streak',false]].map(s=>`<div style="flex:1;${glass(c,0)}border-radius:14px;padding:14px;text-align:center;"><p style="font-size:22px;font-weight:700;color:${s[2]?c.acc:c.t1};">${s[0]}</p><p style="font-size:10px;color:${c.t3};margin-top:2px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${s[1]}</p>${s[2]?'<p style="font-size:10px;color:'+c.acc+';margin-top:3px;font-weight:600;">+12%</p>':''}</div>`).join('')}
    </div>
    <!-- Recent -->
    <div style="padding:0 20px;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><p style="font-size:16px;font-weight:700;color:${c.t1};">Recent Activities</p><p style="font-size:12px;color:${c.acc};font-weight:600;cursor:pointer;">View All</p></div>
      ${[['Morning Run','5.2 km · 32:14',c.ok],['Evening Walk','3.1 km · 38:05',c.warn],['Speed Run','7.8 km · 42:30',c.ok]].map(a=>`<div style="${glass(c,0)}border-radius:14px;padding:14px;margin-bottom:8px;display:flex;align-items:center;gap:12px;"><div style="width:42px;height:42px;border-radius:12px;background:${c.accS};display:flex;align-items:center;justify-content:center;">${IC.route(c.acc,1.7)}</div><div style="flex:1;min-width:0;"><p style="font-size:14px;font-weight:600;color:${c.t1};">${a[0]}</p><p style="font-size:12px;color:${c.t3};">${a[1]}</p></div><div style="width:8px;height:8px;border-radius:50%;background:${a[2]};flex-shrink:0;"></div></div>`).join('')}
    </div>
  </div>
  ${dock(c,'home')}
</div>`;

// ── Screen 03: Explore ────────────────────────────────
const explore = (c) => `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
  <div style="${sb(c)}"><span>9:41</span><div style="position:absolute;left:50%;transform:translateX(-50%);width:126px;height:34px;background:#1A1E2C;border-radius:20px;"></div><div style="display:flex;gap:6px;"><div style="width:18px;height:10px;border:1.5px solid ${c.t1};border-radius:2px;position:relative;overflow:hidden;"><div style="position:absolute;right:1px;top:1px;bottom:1px;width:70%;background:${c.t1};border-radius:1px;"></div></div><svg width="14" height="12" viewBox="0 0 14 12" fill="${c.t1}"><rect x="0" y="5" width="3" height="7" rx="0.5"/><rect x="4" y="4" width="3" height="8" rx="0.5"/><rect x="8" y="1" width="3" height="11" rx="0.5"/><rect x="12" y="3" width="2" height="9" rx="0.5"/></svg></div></div>
  <div style="height:108px;${glass(c,0)}display:flex;align-items:center;padding:0 20px;border-top:none;border-left:none;border-right:none;"><span style="font-size:22px;font-weight:700;color:${c.t1};">Explore</span><div style="margin-left:auto;width:36px;height:36px;border-radius:50%;background:${c.accS};display:flex;align-items:center;justify-content:center;">${IC.mapPin(c.acc,1.7)}</div></div>
  <div style="flex:1;display:flex;flex-direction:column;overflow:hidden;position:relative;">
    <!-- Map area -->
    <div style="flex:1;background:${c.map1};position:relative;overflow:hidden;">
      <div style="position:absolute;inset:0;background:${c.isL?'linear-gradient(135deg,#CDD5E5,#E2E8F2)':'linear-gradient(135deg,#3E4358,#2E3344)'};"></div>
      <svg width="100%" height="100%" viewBox="0 0 390 500" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;">
        ${c.isL?`<defs><pattern id="mg" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0 40L40 0" stroke="#5B9FD6" stroke-width="0.4" opacity="0.2"/></pattern></defs><rect width="390" height="500" fill="url(#mg)"/>`:''}
        <path d="M50,420 Q100,340 160,360 T260,280 T330,200 T370,120" fill="none" stroke="${c.acc}" stroke-width="3" opacity="0.4"/>
        <path d="M50,420 Q100,340 160,360 T260,280 T330,200 T370,120" fill="none" stroke="${c.acc}" stroke-width="10" opacity="0.05" stroke-linecap="round"/>
        <circle cx="50" cy="420" r="10" fill="${c.acc}" opacity="0.25"/><circle cx="370" cy="120" r="8" fill="${c.acc}" opacity="0.5"/>
      </svg>
      <!-- GPS -->
      <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:8px;">
        <div style="width:56px;height:56px;border-radius:50%;background:${c.accS};display:flex;align-items:center;justify-content:center;border:2px solid ${c.accG};backdrop-filter:blur(8px);${ie(c)}">${IC.location(c.acc,1.8)}</div>
        <span style="font-size:11px;color:${c.t1};font-weight:600;background:${c.s};padding:4px 12px;border-radius:20px;backdrop-filter:blur(8px);border:1px solid ${c.line};">GPS Active</span>
      </div>
    </div>
    <!-- Layer chooser -->
    <div style="padding:12px 20px;${glass(c,1)}border-bottom:none;border-left:none;border-right:none;display:flex;gap:6px;justify-content:center;">
      ${['Terrain','Satellite','Trails','Territories'].map((l,i)=>`<button style="padding:7px 14px;border-radius:9px;border:1px solid ${i===3?c.acc:c.line};background:${i===3?c.accM:c.s};color:${i===3?c.acc:c.t2};font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;">${l}</button>`).join('')}
    </div>
  </div>
  ${dock(c,'explore')}
</div>`;

// ── Screen 04: Arena ──────────────────────────────────
const arena = (c) => `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
  <div style="${sb(c)}"><span>9:41</span><div style="position:absolute;left:50%;transform:translateX(-50%);width:126px;height:34px;background:#1A1E2C;border-radius:20px;"></div><div style="display:flex;gap:6px;"><div style="width:18px;height:10px;border:1.5px solid ${c.t1};border-radius:2px;position:relative;overflow:hidden;"><div style="position:absolute;right:1px;top:1px;bottom:1px;width:70%;background:${c.t1};border-radius:1px;"></div></div><svg width="14" height="12" viewBox="0 0 14 12" fill="${c.t1}"><rect x="0" y="5" width="3" height="7" rx="0.5"/><rect x="4" y="4" width="3" height="8" rx="0.5"/><rect x="8" y="1" width="3" height="11" rx="0.5"/><rect x="12" y="3" width="2" height="9" rx="0.5"/></svg></div></div>
  <div style="height:108px;${glass(c,0)}display:flex;align-items:center;padding:0 20px;gap:16px;border-top:none;border-left:none;border-right:none;"><span style="font-size:22px;font-weight:700;color:${c.t1};">Arena</span>${IC.trophy(c.t1,1.8)}</div>
  <div style="flex:1;overflow-y:auto;padding-bottom:100px;">
    <div style="display:flex;gap:4px;padding:0 20px 14px;"><button style="flex:1;padding:10px;border-radius:10px;border:none;background:${c.acc};color:${c.isL?'#fff':'#1A1E2C'};font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;">Territories</button><button style="flex:1;padding:10px;border-radius:10px;border:none;background:${c.s};color:${c.t2};font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;">Challenges</button><button style="flex:1;padding:10px;border-radius:10px;border:none;background:${c.s};color:${c.t2};font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;">Rankings</button></div>
    <div style="padding:0 20px;display:flex;flex-direction:column;gap:10px;">
      ${[['Downtown District','2.4 km\u00B2 \u00B7 3 active','Owned'],['Riverside Park','1.8 km\u00B2 \u00B7 1 active','Contested']].map(t=>`<div style="${glass(c,0)}border-radius:14px;padding:14px;display:flex;align-items:center;gap:12px;"><div style="width:44px;height:44px;border-radius:12px;background:${c.accS};display:flex;align-items:center;justify-content:center;">${IC.target(c.acc,1.7)}</div><div style="flex:1;"><p style="font-size:14px;font-weight:700;color:${c.t1};">${t[0]}</p><p style="font-size:12px;color:${c.t3};">${t[1]}</p></div><span style="padding:4px 10px;border-radius:8px;background:${t[2]==='Owned'?c.accS:c.accM};color:${c.acc};font-size:10px;font-weight:600;">${t[2]}</span></div>`).join('')}
    </div>
    <div style="padding:14px 20px 0;margin-top:14px;"><p style="font-size:15px;font-weight:700;color:${c.t1};margin-bottom:10px;">Leaderboard</p>
      ${[['You','42.5 km','\u235F'],['Alex K.','38.2 km','4'],['Sam T.','51.0 km','\u00B1']].map((p,i)=>`<div style="display:flex;align-items:center;gap:12px;padding:9px 0;${i<2?'border-bottom:1px solid '+c.line:''}"><span style="width:24px;font-size:13px;font-weight:700;color:${c.t3};text-align:center;">${p[2]}</span><div style="width:30px;height:30px;border-radius:50%;background:${c.s};"></div><span style="flex:1;font-size:14px;font-weight:${p[0]==='You'?'700':'500'};color:${p[0]==='You'?c.acc:c.t1};">${p[0]}</span><span style="font-size:13px;font-weight:600;color:${c.t2};">${p[1]}</span></div>`).join('')}
    </div>
  </div>
  ${dock(c,'arena')}
</div>`;

// ── Screen 05: GO ─────────────────────────────────────
const go = (c) => `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
  <div style="${sb(c)}"><span>9:41</span><div style="position:absolute;left:50%;transform:translateX(-50%);width:126px;height:34px;background:#1A1E2C;border-radius:20px;"></div><div style="display:flex;gap:6px;"><div style="width:18px;height:10px;border:1.5px solid ${c.t1};border-radius:2px;position:relative;overflow:hidden;"><div style="position:absolute;right:1px;top:1px;bottom:1px;width:70%;background:${c.t1};border-radius:1px;"></div></div><svg width="14" height="12" viewBox="0 0 14 12" fill="${c.t1}"><rect x="0" y="5" width="3" height="7" rx="0.5"/><rect x="4" y="4" width="3" height="8" rx="0.5"/><rect x="8" y="1" width="3" height="11" rx="0.5"/><rect x="12" y="3" width="2" height="9" rx="0.5"/></svg></div></div>
  <div style="height:108px;${glass(c,0)}display:flex;align-items:center;padding:0 20px;border-top:none;border-left:none;border-right:none;"><span style="font-size:22px;font-weight:700;color:${c.t1};">GO</span>${IC.go(c.acc,2)}</div>
  <div style="flex:1;overflow-y:auto;padding-bottom:100px;display:flex;flex-direction:column;align-items:center;">
    <div style="width:100%;padding:20px;"><p style="font-size:12px;color:${c.t3};font-weight:600;margin-bottom:8px;padding-left:4px;text-transform:uppercase;letter-spacing:0.5px;">Workout Mode</p>
      <div style="display:flex;gap:10px;"><div style="flex:1;${glass(c,1)}border-radius:18px;padding:20px 14px;text-align:center;border:2px solid ${c.acc};">${IC.route(c.acc,2)}<p style="color:${c.t1};font-size:15px;font-weight:700;margin-top:8px;">Run</p><p style="color:${c.t3};font-size:11px;">Free / Target</p></div>
        <div style="flex:1;${glass(c,0)}border-radius:18px;padding:20px 14px;text-align:center;border:1px solid ${c.line};">${IC.mapPin(c.t2,1.8)}<p style="color:${c.t1};font-size:15px;font-weight:700;margin-top:8px;">Walk</p><p style="color:${c.t3};font-size:11px;">Free / Target</p></div></div>
    </div>
    <div style="width:100%;padding:0 20px;"><p style="font-size:12px;color:${c.t3};font-weight:600;margin-bottom:8px;padding-left:4px;text-transform:uppercase;letter-spacing:0.5px;">Preferences</p>
      ${[['Auto-pause','ON'],['Voice feedback','ON'],['GPS accuracy','High']].map(p=>`<div style="${glass(c,0)}border-radius:12px;padding:13px 14px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;"><span style="font-size:14px;color:${c.t1};">${p[0]}</span><span style="font-size:13px;color:${c.acc};font-weight:600;">${p[1]}</span></div>`).join('')}
    </div>
    <div style="margin-top:auto;padding:20px;width:100%;"><button style="width:100%;padding:16px;border-radius:16px;background:${c.acc};color:${c.isL?'#fff':'#1A1E2C'};font-size:16px;font-weight:700;border:none;cursor:pointer;font-family:inherit;box-shadow:0 8px 32px ${c.accG};">Start Workout</button></div>
  </div>
  ${dock(c,'go')}
</div>`;

// ── Screen 06: Live Recording ─────────────────────────
const live = (c) => `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
  <div style="${sb(c)}"><span>9:41</span><div style="position:absolute;left:50%;transform:translateX(-50%);width:126px;height:34px;background:#1A1E2C;border-radius:20px;"></div><div style="display:flex;gap:6px;"><div style="width:18px;height:10px;border:1.5px solid ${c.t1};border-radius:2px;position:relative;overflow:hidden;"><div style="position:absolute;right:1px;top:1px;bottom:1px;width:70%;background:${c.t1};border-radius:1px;"></div></div><svg width="14" height="12" viewBox="0 0 14 12" fill="${c.t1}"><rect x="0" y="5" width="3" height="7" rx="0.5"/><rect x="4" y="4" width="3" height="8" rx="0.5"/><rect x="8" y="1" width="3" height="11" rx="0.5"/><rect x="12" y="3" width="2" height="9" rx="0.5"/></svg></div></div>
  <div style="flex:1;position:relative;overflow:hidden;background:${c.map1};">
    <div style="position:absolute;inset:0;background:${c.isL?'linear-gradient(135deg,#CDD5E5,#E2E8F2)':'linear-gradient(135deg,#3E4358,#2E3344)'};"></div>
    <svg width="100%" height="100%" viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;"><path d="M70,580 Q120,460 170,480 T270,380 T340,300 T360,220" fill="none" stroke="${c.acc}" stroke-width="3" opacity="0.5"/><path d="M70,580 Q120,460 170,480 T270,380 T340,300 T360,220" fill="none" stroke="${c.acc}" stroke-width="10" opacity="0.05" stroke-linecap="round"/><circle cx="70" cy="580" r="8" fill="#4CD964" opacity="0.7"/><circle cx="360" cy="220" r="6" fill="${c.acc}" opacity="0.5"/></svg>
    <div style="position:absolute;top:52px;left:0;right:0;padding:8px 20px;${glass(c,1)}border-top:none;border-left:none;border-right:none;display:flex;justify-content:space-between;align-items:center;"><div style="display:flex;align-items:center;gap:8px;"><div style="width:10px;height:10px;border-radius:50%;background:#4CD964;animation:pulse 2s infinite;"></div><span style="font-size:13px;font-weight:600;color:${c.t1};">Recording</span></div><span style="font-size:20px;font-weight:700;color:${c.t1};font-variant-numeric:tabular-nums;">00:32:14</span></div>
    <div style="position:absolute;bottom:140px;left:0;right:0;display:flex;justify-content:center;gap:10px;padding:0 16px;">
      ${[['5.24','km','#4CD964'],["5'58\"",'/km',c.t1],['312','kcal',c.t1],['138','bpm',c.t1]].map(k=>`<div style="${glass(c,1)}border-radius:14px;padding:12px 16px;text-align:center;min-width:75px;${ie(c)}"><p style="font-size:18px;font-weight:700;color:${k[2]};">${k[0]}</p><p style="font-size:9px;color:${c.t3};font-weight:600;letter-spacing:0.5px;text-transform:uppercase;">${k[1]}</p></div>`).join('')}
    </div>
  </div>
  <div style="padding:14px 20px;${glass(c,1)}border-bottom:none;border-left:none;border-right:none;display:flex;justify-content:center;gap:20px;align-items:center;">
    ${[IC.stop(c.t1,2.2),IC.pause(c.t1,2.2),IC.x(c.danger,2.2)].map(ic=>`<div style="width:50px;height:50px;border-radius:50%;background:${c.s};display:flex;align-items:center;justify-content:center;border:1px solid ${c.line};${ie(c)}cursor:pointer;">${ic}</div>`).join('')}
  </div>
  ${dock(c,'go')}
</div>`;

// ── Screen 07: Completion ─────────────────────────────
const completion = (c) => {
  const pct=78, r=68;
  return `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
    <div style="${sb(c)}"><span>9:41</span><div style="position:absolute;left:50%;transform:translateX(-50%);width:126px;height:34px;background:#1A1E2C;border-radius:20px;"></div><div style="display:flex;gap:6px;"><div style="width:18px;height:10px;border:1.5px solid ${c.t1};border-radius:2px;position:relative;overflow:hidden;"><div style="position:absolute;right:1px;top:1px;bottom:1px;width:70%;background:${c.t1};border-radius:1px;"></div></div><svg width="14" height="12" viewBox="0 0 14 12" fill="${c.t1}"><rect x="0" y="5" width="3" height="7" rx="0.5"/><rect x="4" y="4" width="3" height="8" rx="0.5"/><rect x="8" y="1" width="3" height="11" rx="0.5"/><rect x="12" y="3" width="2" height="9" rx="0.5"/></svg></div></div>
    <div style="flex:1;overflow-y:auto;padding-bottom:100px;display:flex;flex-direction:column;align-items:center;padding-top:40px;">
      <div style="position:relative;width:150px;height:150px;margin-bottom:20px;"><svg width="150" height="150" viewBox="0 0 150 150" style="transform:rotate(-90deg);"><circle cx="75" cy="75" r="${r}" fill="none" stroke="${c.line}" stroke-width="9"/><circle cx="75" cy="75" r="${r}" fill="none" stroke="${c.acc}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${2*Math.PI*r*pct/100} ${2*Math.PI*r}"/></svg><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;"><span style="font-size:34px;font-weight:700;color:${c.t1};">5.24</span><span style="font-size:11px;color:${c.t3};font-weight:600;">km</span></div></div>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:20px;${glass(c,0)}border-radius:12px;padding:8px 16px;">${IC.trophy(c.acc,1.6)}<span style="font-size:13px;font-weight:600;color:${c.acc};">New Personal Best!</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;padding:0 20px;">
        ${[['Time','32:14'],['Avg Pace',"5'58\""],['Calories','312'],['Avg HR','138 bpm'],['Elevation','+24m'],['Steps','4,218']].map(s=>`<div style="${glass(c,0)}border-radius:14px;padding:13px;"><p style="font-size:10px;color:${c.t3};font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${s[0]}</p><p style="font-size:17px;font-weight:700;color:${c.t1};margin-top:3px;">${s[1]}</p></div>`).join('')}
      </div>
      <div style="display:flex;gap:10px;margin-top:20px;width:100%;padding:0 20px;"><button style="flex:1;padding:14px;border-radius:14px;background:${c.acc};color:${c.isL?'#fff':'#1A1E2C'};font-size:15px;font-weight:700;border:none;cursor:pointer;font-family:inherit;">Save</button><button style="padding:14px 16px;border-radius:14px;background:${c.s};color:${c.t1};font-size:15px;font-weight:600;border:1px solid ${c.line};cursor:pointer;font-family:inherit;">${IC.share(c.t1,1.7)}</button></div>
    </div>
  </div>`;
};

// ── Screen 08: Activity Detail ────────────────────────
const detail = (c) => `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
  <div style="height:108px;${glass(c,0)}display:flex;align-items:center;padding:0 20px;gap:14px;border-top:none;border-left:none;border-right:none;"><div style="width:36px;height:36px;border-radius:50%;background:${c.accS};display:flex;align-items:center;justify-content:center;">${IC.back(c.t1)}</div><div><span style="font-size:17px;font-weight:700;color:${c.t1};">Morning Run</span><br><span style="font-size:11px;color:${c.t3};">Today, 7:24 AM</span></div></div>
  <div style="flex:1;overflow-y:auto;padding-bottom:100px;">
    <div style="height:180px;margin:10px 20px;border-radius:16px;background:${c.map1};position:relative;overflow:hidden;"><div style="position:absolute;inset:0;background:${c.isL?'linear-gradient(135deg,#CDD5E5,#E2E8F2)':'linear-gradient(135deg,#3E4358,#2E3344)'};"></div><svg width="100%" height="100%" viewBox="0 0 350 180" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;"><path d="M30,150 Q80,110 120,130 T200,90 T280,50 T320,30" fill="none" stroke="${c.acc}" stroke-width="2.5" opacity="0.5"/><circle cx="30" cy="150" r="5" fill="${c.acc}" opacity="0.7"/><circle cx="320" cy="30" r="4" fill="${c.acc}" opacity="0.4"/></svg></div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;padding:0 20px;">
      ${[['5.24','km',c.acc],["5'58\"",'/km',c.t1],['312','kcal',c.t1],['138','bpm',c.t1],['32:14','time',c.t1],['+24m','elev',c.t1]].map(s=>`<div style="${glass(c,0)}border-radius:12px;padding:12px;text-align:center;"><p style="font-size:17px;font-weight:700;color:${s[2]};">${s[0]}</p><p style="font-size:9px;color:${c.t3};font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${s[1]}</p></div>`).join('')}
    </div>
    <div style="display:flex;gap:8px;padding:14px 20px 0;flex-wrap:wrap;">${[IC.route(c.acc,1.6),IC.graph(c.acc,1.6),IC.share(c.t2,1.6),IC.edit(c.t2,1.6)].map(ic=>`<div style="${glass(c,0)}border-radius:12px;width:42px;height:42px;display:flex;align-items:center;justify-content:center;cursor:pointer;">${ic}</div>`).join('')}</div>
    <div style="padding:14px 20px 0;"><p style="font-size:13px;font-weight:700;color:${c.t1};margin-bottom:8px;">Pace</p><div style="${glass(c,0)}border-radius:14px;padding:14px;height:120px;"><svg width="100%" height="100%" viewBox="0 0 310 90" preserveAspectRatio="none"><path d="M0,75 L31,65 L62,70 L93,55 L124,45 L155,50 L186,35 L217,30 L248,40 L279,25 L310,20" fill="none" stroke="${c.acc}" stroke-width="2"/><path d="M0,75 L31,65 L62,70 L93,55 L124,45 L155,50 L186,35 L217,30 L248,40 L279,25 L310,25 V90 H0Z" fill="${c.accG}"/></svg></div></div>
  </div>
  ${dock(c,'home')}
</div>`;

// ── Screen 09: Crew ───────────────────────────────────
const crew = (c) => `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
  <div style="${sb(c)}"><span>9:41</span><div style="position:absolute;left:50%;transform:translateX(-50%);width:126px;height:34px;background:#1A1E2C;border-radius:20px;"></div><div style="display:flex;gap:6px;"><div style="width:18px;height:10px;border:1.5px solid ${c.t1};border-radius:2px;position:relative;overflow:hidden;"><div style="position:absolute;right:1px;top:1px;bottom:1px;width:70%;background:${c.t1};border-radius:1px;"></div></div><svg width="14" height="12" viewBox="0 0 14 12" fill="${c.t1}"><rect x="0" y="5" width="3" height="7" rx="0.5"/><rect x="4" y="4" width="3" height="8" rx="0.5"/><rect x="8" y="1" width="3" height="11" rx="0.5"/><rect x="12" y="3" width="2" height="9" rx="0.5"/></svg></div></div>
  <div style="height:108px;${glass(c,0)}display:flex;align-items:center;padding:0 20px;gap:16px;border-top:none;border-left:none;border-right:none;"><span style="font-size:22px;font-weight:700;color:${c.t1};">Crew</span>${IC.users(c.t1)}</div>
  <div style="flex:1;overflow-y:auto;padding-bottom:100px;">
    <div style="padding:14px 20px;"><p style="font-size:11px;color:${c.t3};font-weight:600;margin-bottom:8px;padding-left:4px;text-transform:uppercase;letter-spacing:0.5px;">Suggested Friends</p><div style="display:flex;gap:12px;overflow-x:auto;padding-bottom:6px;">${[['Alex K.','48.2 km'],['Sam T.','51.0 km'],['Jordan M.','36.7 km'],['Riley P.','42.1 km']].map(f=>`<div style="${glass(c,0)}border-radius:14px;padding:14px;text-align:center;min-width:100px;"><div style="width:44px;height:44px;border-radius:50%;background:${c.s};margin:0 auto 6px;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:${c.acc};">${f[0][0]}</div><p style="font-size:12px;font-weight:600;color:${c.t1};">${f[0]}</p><p style="font-size:10px;color:${c.t3};">${f[1]}</p><button style="margin-top:6px;padding:4px 12px;border-radius:7px;border:1px solid ${c.acc};background:${c.accS};color:${c.acc};font-size:10px;font-weight:600;cursor:pointer;font-family:inherit;">Add</button></div>`).join('')}</div></div>
    <div style="padding:0 20px;"><p style="font-size:11px;color:${c.t3};font-weight:600;margin-bottom:8px;padding-left:4px;text-transform:uppercase;letter-spacing:0.5px;">My Crew</p>
      ${[['Alex K.',"Alex ran 5.2 km today",'2m'],['Sam T.','Sam completed a challenge!','1h'],['Jordan M.','Jordan set a new record','3h'],['Riley P.',"Riley's weekly goal achieved",'5h']].map(f=>`<div style="${glass(c,0)}border-radius:14px;padding:13px;margin-bottom:8px;display:flex;align-items:center;gap:12px;"><div style="width:40px;height:40px;border-radius:50%;background:${c.s};display:flex;align-items:center;justify-content:center;font-weight:700;color:${c.acc};font-size:15px;">${f[0][0]}</div><div style="flex:1;min-width:0;"><p style="font-size:13px;font-weight:600;color:${c.t1};">${f[0]}</p><p style="font-size:11px;color:${c.t3};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${f[1]}</p></div><span style="font-size:10px;color:${c.t3};flex-shrink:0;">${f[2]}</span></div>`).join('')}
    </div>
  </div>
  ${dock(c,'crew')}
</div>`;

// ── Screen 10: You ────────────────────────────────────
const you = (c) => `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
  <div style="${sb(c)}"><span>9:41</span><div style="position:absolute;left:50%;transform:translateX(-50%);width:126px;height:34px;background:#1A1E2C;border-radius:20px;"></div><div style="display:flex;gap:6px;"><div style="width:18px;height:10px;border:1.5px solid ${c.t1};border-radius:2px;position:relative;overflow:hidden;"><div style="position:absolute;right:1px;top:1px;bottom:1px;width:70%;background:${c.t1};border-radius:1px;"></div></div><svg width="14" height="12" viewBox="0 0 14 12" fill="${c.t1}"><rect x="0" y="5" width="3" height="7" rx="0.5"/><rect x="4" y="4" width="3" height="8" rx="0.5"/><rect x="8" y="1" width="3" height="11" rx="0.5"/><rect x="12" y="3" width="2" height="9" rx="0.5"/></svg></div></div>
  <div style="flex:1;overflow-y:auto;padding-bottom:100px;">
    <div style="height:150px;background:${c.photoBg};display:flex;align-items:flex-end;padding:20px;position:relative;overflow:hidden;"><div style="position:absolute;inset:0;background:${c.isL?'linear-gradient(transparent 40%,rgba(26,30,44,0.7))':'linear-gradient(transparent 40%,rgba(0,0,0,0.5))'};"></div><div style="position:relative;z-index:2;display:flex;align-items:center;gap:14px;"><div style="width:52px;height:52px;border-radius:50%;background:${c.accS};display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;color:${c.acc};border:2px solid ${c.accG};">Y</div><div><p style="color:#fff;font-size:17px;font-weight:700;">Yash</p><p style="color:rgba(255,255,255,0.6);font-size:13px;">Guest · Runner</p></div></div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;padding:14px 20px;">
      ${[['142.5','km total'],['89','runs'],['5','streak']].map(s=>`<div style="${glass(c,0)}border-radius:14px;padding:14px;text-align:center;"><p style="font-size:19px;font-weight:700;color:${c.t1};">${s[0]}</p><p style="font-size:10px;color:${c.t3};">${s[1]}</p></div>`).join('')}
    </div>
    <div style="padding:0 20px;">${[['Stats',IC.graph(c.acc,1.7)],['Achievements',IC.star(c.acc,1.7)],['Goals',IC.target(c.acc,1.7)],['Activity History',IC.clock(c.acc,1.7)],['Story Studio',IC.camera(c.acc,1.7)],['Settings',IC.settings(c.t2,1.7)],['Sign Out',IC.logout(c.t2,1.7)]].map((m,i)=>`<div style="${glass(c,0)}border-radius:12px;padding:13px 14px;margin-bottom:7px;display:flex;align-items:center;gap:12px;cursor:pointer;"><div style="width:34px;height:34px;border-radius:10px;background:${c.accS};display:flex;align-items:center;justify-content:center;">${m[1]}</div><span style="flex:1;font-size:14px;color:${c.t1};font-weight:${i>=5?'400':'500'};">${m[0]}</span>${IC.chevron(c.t3,1.5)}</div>`).join('')}</div>
  </div>
  ${dock(c,'you')}
</div>`;

// ── Screen 11: Settings ───────────────────────────────
const settings = (c) => `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
  <div style="${sb(c)}"><span>9:41</span><div style="position:absolute;left:50%;transform:translateX(-50%);width:126px;height:34px;background:#1A1E2C;border-radius:20px;"></div><div style="display:flex;gap:6px;"><div style="width:18px;height:10px;border:1.5px solid ${c.t1};border-radius:2px;position:relative;overflow:hidden;"><div style="position:absolute;right:1px;top:1px;bottom:1px;width:70%;background:${c.t1};border-radius:1px;"></div></div><svg width="14" height="12" viewBox="0 0 14 12" fill="${c.t1}"><rect x="0" y="5" width="3" height="7" rx="0.5"/><rect x="4" y="4" width="3" height="8" rx="0.5"/><rect x="8" y="1" width="3" height="11" rx="0.5"/><rect x="12" y="3" width="2" height="9" rx="0.5"/></svg></div></div>
  <div style="height:108px;${glass(c,0)}display:flex;align-items:center;padding:0 20px;gap:16px;border-top:none;border-left:none;border-right:none;"><div style="width:36px;height:36px;border-radius:50%;background:${c.accS};display:flex;align-items:center;justify-content:center;">${IC.back(c.t1)}</div><span style="font-size:18px;font-weight:700;color:${c.t1};">Settings</span></div>
  <div style="flex:1;overflow-y:auto;padding:16px 20px;display:flex;flex-direction:column;gap:7px;">
    ${[['Appearance','Light / Dark mode, motion',true],['Units','Metric / Imperial',false],['Notifications','Push & in-app',true],['Recording','Countdown, GPS, screen-off',false],['Privacy','Discovery, data sharing',false],['Maps','Mapbox token, style',false],['About','Version 1.0.3',false]].map(s=>`<div style="${glass(c,0)}border-radius:12px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;"><div><p style="font-size:14px;font-weight:600;color:${c.t1};">${s[0]}</p><p style="font-size:11px;color:${c.t3};">${s[1]}</p></div><div style="display:flex;align-items:center;gap:8px;">${s[2]?`<div style="width:42px;height:24px;border-radius:12px;background:${c.acc};position:relative;"><div style="width:20px;height:20px;border-radius:50%;background:#fff;position:absolute;top:2px;right:2px;box-shadow:0 1px 3px rgba(0,0,0,0.2);"></div></div>`:IC.chevron(c.t3,1.5)}</div></div>`).join('')}
  </div>
  <div style="padding:20px;text-align:center;"><p style="font-size:11px;color:${c.t3};">FunRun v1.0.3 · Built with care</p></div>
</div>`;

// ── Screen 12: Story Studio ───────────────────────────
const studio = (c) => `<div style="width:390px;height:844px;background:${c.bg};display:flex;flex-direction:column;font-family:'Manrope','Space Grotesk',sans-serif;overflow:hidden;border-radius:44px;">
  <div style="${sb(c)}"><span>9:41</span><div style="position:absolute;left:50%;transform:translateX(-50%);width:126px;height:34px;background:#1A1E2C;border-radius:20px;"></div><div style="display:flex;gap:6px;"><div style="width:18px;height:10px;border:1.5px solid ${c.t1};border-radius:2px;position:relative;overflow:hidden;"><div style="position:absolute;right:1px;top:1px;bottom:1px;width:70%;background:${c.t1};border-radius:1px;"></div></div><svg width="14" height="12" viewBox="0 0 14 12" fill="${c.t1}"><rect x="0" y="5" width="3" height="7" rx="0.5"/><rect x="4" y="4" width="3" height="8" rx="0.5"/><rect x="8" y="1" width="3" height="11" rx="0.5"/><rect x="12" y="3" width="2" height="9" rx="0.5"/></svg></div></div>
  <div style="height:108px;${glass(c,0)}display:flex;align-items:center;padding:0 20px;gap:16px;border-top:none;border-left:none;border-right:none;"><div style="width:36px;height:36px;border-radius:50%;background:${c.accS};display:flex;align-items:center;justify-content:center;">${IC.back(c.t1)}</div><span style="font-size:18px;font-weight:700;color:${c.t1};">Story Studio</span></div>
  <div style="flex:1;overflow-y:auto;padding-bottom:100px;display:flex;flex-direction:column;">
    <div style="height:320px;margin:10px 20px;border-radius:16px;background:${c.photoBg};position:relative;overflow:hidden;display:flex;align-items:flex-end;padding:16px;"><div style="position:absolute;inset:0;background:${c.isL?'linear-gradient(transparent 55%,rgba(26,30,44,0.75))':'linear-gradient(transparent 55%,rgba(0,0,0,0.6))'};"></div><div style="position:relative;z-index:2;"><p style="color:#fff;font-size:22px;font-weight:700;line-height:1.3;">Morning Run</p><p style="color:rgba(255,255,255,0.7);font-size:13px;">5.24 km · 32:14 · Today</p></div></div>
    <p style="font-size:12px;color:${c.t3};font-weight:600;margin-bottom:8px;padding-left:20px;text-transform:uppercase;letter-spacing:0.5px;">Style</p>
    <div style="display:flex;gap:8px;padding:0 20px;overflow-x:auto;">${[['Morning\nDiary','#F5E6D3','#333'],['Run\nClub','#2C3E50','#fff'],['Clean\nOverlay','transparent',c.acc],['After\nHours','#1A0A2E','#fff'],['Editorial','#0A0A0A','#fff']].map(s=>`<div style="min-width:64px;height:64px;border-radius:12px;background:${s[1]};${s[1]==='transparent'?'border:2px dashed '+c.acc+'':'border:1px solid '+c.line};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:${s[2]};text-align:center;line-height:1.3;cursor:pointer;">${s[0].replace('\n','<br>')}</div>`).join('')}</div>
    <div style="padding:16px 20px;margin-top:auto;"><button style="width:100%;padding:14px;border-radius:14px;background:${c.acc};color:${c.isL?'#fff':'#1A1E2C'};font-size:15px;font-weight:700;border:none;cursor:pointer;font-family:inherit;">Export Story</button></div>
  </div>
</div>`;

// ── Generate ──────────────────────────────────────────
saveScreen('01-welcome', welcome(L));
saveScreen('02-home', home(L));
saveScreen('03-explore', explore(L));
saveScreen('04-arena', arena(L));
saveScreen('05-go', go(L));
saveScreen('06-live', live(L));
saveScreen('07-completion', completion(L));
saveScreen('08-detail', detail(L));
saveScreen('09-crew', crew(L));
saveScreen('10-you', you(L));
saveScreen('11-settings', settings(L));
saveScreen('12-studio', studio(L));

saveScreen('01-welcome-d', welcome(D));
saveScreen('02-home-d', home(D));
saveScreen('03-explore-d', explore(D));
saveScreen('04-arena-d', arena(D));
saveScreen('05-go-d', go(D));
saveScreen('06-live-d', live(D));
saveScreen('07-completion-d', completion(D));
saveScreen('08-detail-d', detail(D));
saveScreen('09-crew-d', crew(D));
saveScreen('10-you-d', you(D));
saveScreen('11-settings-d', settings(D));
saveScreen('12-studio-d', studio(D));

console.log('Generated 24 screen files');
