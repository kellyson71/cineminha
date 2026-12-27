// Itens desenhados em SVG, no mesmo traço de adesivo dos atlas (contorno escuro, luz no alto à esquerda).
// Quadro de 100 × 100. As poltronas ficam em cadeiras.js, no quadro das poses.
const repetir=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const brilho=(d,o=.4)=>`<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width="3.4"/>`
const estrela=(x,y,r,cor='#ffd552',contorno=true)=>{
  const p=repetir(10,i=>{
    const a=Math.PI*(i/5-.5),q=i%2?r*.46:r
    return (i?'L':'M')+(x+q*Math.cos(a)).toFixed(1)+' '+(y+q*Math.sin(a)).toFixed(1)
  })
  return `<path d="${p}Z" fill="${cor}"${contorno?'':' stroke="none"'}/>`
}
const olho=(x,y,r=5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#23141c" stroke="none"/><circle cx="${x+r*.32}" cy="${y-r*.36}" r="${r*.36}" fill="#fff" stroke="none"/>`
const bochecha=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="4.6" ry="2.8" fill="#ff8a9b" fill-opacity=".75" stroke="none"/>`

const desenhos={
  // ---------- Pets ----------
  sapo:()=>`<g class="corpo"><path d="M25 82q-13-1-12 8 0 3 5 3h20q2-13-13-11Zm50 0q13-1 12 8 0 3-5 3H62q-2-13 13-11Z" fill="#4fae4c"/>
    <path d="M50 40c25 0 35 17 34 32-1 14-14 21-34 21S17 86 16 72c-1-15 9-32 34-32Z" fill="#66c95a"/>
    <path d="M50 62c15 0 22 8 21 16-1 9-9 14-21 14s-20-5-21-14c-1-8 6-16 21-16Z" fill="#e9f7b4" stroke="none"/>
    <circle cx="30" cy="36" r="14" fill="#66c95a"/><circle cx="70" cy="36" r="14" fill="#66c95a"/>
    <path d="M22 47q28-15 56 0-3 10-28 10T22 47Z" fill="#66c95a" stroke="none"/>
    <circle cx="30" cy="35" r="9" fill="#fff"/><circle cx="70" cy="35" r="9" fill="#fff"/>${olho(32,36,5.4)}${olho(68,36,5.4)}
    <path d="M26 56q24 15 48 0" fill="none"/>${bochecha(23,61)}${bochecha(77,61)}
    <path d="M36 93q1-9-5-13m33 13q-1-9 5-13" fill="none"/></g>`,
  axolote:()=>`<g class="corpo"><path d="M66 78q22 4 24-15 7 16-4 24-9 7-24 5Z" fill="#ff9dbb"/>
    <g fill="#e94f7d"><path d="M22 34Q8 30 5 18q12 0 21 9ZM18 45Q5 47 0 38q9-6 20-1ZM21 56Q11 65 3 61q4-11 16-13Z"/><path d="M78 34q14-4 17-16-12 0-21 9ZM82 45q13 2 18-7-9-6-20-1ZM79 56q10 9 18 5-4-11-16-13Z"/></g>
    <path d="M33 62h34q8 9 6 21-2 10-23 10t-23-10q-2-12 6-21Z" fill="#ffb6cd"/><path d="M41 71q9-4 18 0 4 9 1 16-10 4-20 0-3-7 1-16Z" fill="#ffe3ec" stroke="none"/>
    <path d="M50 16c22 0 33 12 33 26S70 66 50 66 17 56 17 42s11-26 33-26Z" fill="#ffb6cd"/>
    ${olho(33,42,5)}${olho(67,42,5)}<path d="M40 49q10 11 20 0Z" fill="#a62f55"/>${bochecha(27,51)}${bochecha(73,51)}
    <path d="M30 77q-9 0-10 7m50-7q9 0 10 7M38 92v3m24-3v3" fill="none"/>${brilho('M32 25q7-4 14-4')}</g>`,
  robo:()=>`<g class="corpo"><path d="M50 16V7" fill="none"/><circle class="luz" cx="50" cy="7" r="5" fill="#ff5d5d"/>
    <path d="M12 66q-6 4-4 13m80-13q6 4 4 13" fill="none" stroke-width="6"/>
    <rect x="27" y="58" width="46" height="30" rx="9" fill="#8fa6bf"/><rect x="38" y="66" width="24" height="13" rx="4" fill="#ffc856"/><path d="M43 73h3l2-4 3 7 2-3h4" fill="none" stroke-width="2.2"/>
    <rect x="15" y="16" width="70" height="46" rx="16" fill="#b9cbdd"/><rect x="24" y="25" width="52" height="28" rx="10" fill="#1d2738"/>
    <g fill="#6cf3ea" stroke="none"><rect class="piscar" x="33" y="32" width="8" height="12" rx="4"/><rect class="piscar" x="59" y="32" width="8" height="12" rx="4"/></g><path d="M45 46q5 4 10 0" fill="none" stroke="#6cf3ea" stroke-width="2.6"/>
    <rect x="8" y="31" width="8" height="16" rx="3" fill="#6c829c"/><rect x="84" y="31" width="8" height="16" rx="3" fill="#6c829c"/>
    <rect x="31" y="87" width="14" height="8" rx="4" fill="#6c829c"/><rect x="55" y="87" width="14" height="8" rx="4" fill="#6c829c"/>${brilho('M25 22q6-2 13-2',.75)}</g>`,

  // ---------- Lanches (vão na mão do boneco) ----------
  hotdog:()=>`<g transform="rotate(-24 50 50)"><path d="M12 50q0-17 17-17h42q17 0 17 17 0 21-19 21H31Q12 71 12 50Z" fill="#e6a052"/><rect x="5" y="36" width="90" height="23" rx="11.5" fill="#cb4732"/><path d="M12 55q0 19 19 19h38q19 0 19-19-9 6-38 6t-38-6Z" fill="#f4bd6c"/><path d="M14 46q6-9 12 0t12 0 12 0 12 0 12 0 12 0" fill="none" stroke="#ffd84a" stroke-width="5"/>${brilho('M22 68q9 3 20 3')}</g>`,
  nachos:()=>`<path d="M30 38 18 12l28 14Zm20-6 6-26 17 24Zm18 8 22-20-2 27Z" fill="#f7b93d"/><path d="M40 40 33 8l28 22Z" fill="#ffcf5b"/><path d="M36 26l3 3m9-8 3 3m18-4 2 3m-44 0 2 2" stroke="#b86a1a" stroke-width="3"/><path d="M12 42h76l-9 46q-1 6-7 6H28q-6 0-7-6Z" fill="#d8433b"/><path d="M12 42h76l-3 14q-7 9-13 0-6 13-13 2-6 9-12-1-7 12-14 1-7 8-18-3Z" fill="#ffd24d"/><path d="M34 72h32v9H34z" fill="#fff1d0"/>${brilho('M21 62l4 21')}`,
  pizza:()=>`<path d="M14 24 50 95 87 24Q51 6 14 24Z" fill="#ffc94f"/><path d="M9 25Q50-2 92 25q3 8-6 9Q51 14 15 34q-9-1-6-9Z" fill="#cf7d35"/><circle cx="39" cy="40" r="8" fill="#d63f35"/><circle cx="62" cy="44" r="7.5" fill="#d63f35"/><circle cx="50" cy="65" r="7" fill="#d63f35"/><path d="M50 40q5-4 8-1m-19 15q3 4 7 2" stroke="#3f9a4c" stroke-width="4" fill="none"/>${brilho('M22 23q14-7 28-7')}`,
  algodao:()=>`<path d="M46 60h9l-3 37h-4Z" fill="#fff4e0"/><path d="M50 6c14 0 19 9 18 15 11 0 17 9 14 18 6 9-1 22-14 22-5 7-31 7-36 0-13 0-20-13-14-22-3-9 3-18 14-18-1-6 4-15 18-15Z" fill="#ff9fd0"/><path d="M27 41q9 9 22 4t24 3M34 25q12 7 28-1" fill="none" stroke="#ff6bb4" stroke-width="3.4"/>${brilho('M37 15q6-5 12-4',.8)}`,
  cha:()=>`<path d="M57 28 66 2" stroke="#ff6e92" stroke-width="8"/><path d="M22 30h56l-7 58q-1 7-8 7H37q-7 0-8-7Z" fill="#e8b98a"/><path d="M24 44h52l-5 44q-1 7-8 7H37q-7 0-8-7Z" fill="#c98d5b" stroke="none"/><g fill="#3a2027" stroke="none">${repetir(9,i=>`<circle cx="${37+(i%4)*9+(i>3?-3:0)+(i>7?14:0)}" cy="${87-Math.floor(i/4)*9}" r="4.2"/>`)}</g><path d="M22 30h56l-7 58q-1 7-8 7H37q-7 0-8-7Z" fill="none"/><path d="M17 23q33-11 66 0v9H17Z" fill="#fff4e6"/>${brilho('M32 50l3 26',.6)}`,

  // ---------- Chapéus ----------
  gorro:()=>`<path d="M17 74Q18 24 58 20q24 0 27 27 3 12-4 17-9-19-19-17 13 10 15 27Z" fill="#dd3b3f"/><rect x="9" y="70" width="76" height="20" rx="10" fill="#fff"/><circle cx="82" cy="65" r="11" fill="#fff"/>${brilho('M30 55q5-18 20-24')}`,
  aureola:()=>`<ellipse class="brilha" cx="50" cy="58" rx="40" ry="15" fill="none" stroke="#7a4a10" stroke-width="15"/><ellipse cx="50" cy="58" rx="40" ry="15" fill="none" stroke="#ffd85a" stroke-width="9"/><path d="M15 54q8-9 30-10" fill="none" stroke="#fffbe0" stroke-width="3.4"/>`,
  orelhas:()=>`<path d="M14 88Q16 60 50 60t36 28" fill="none" stroke="#2f2028" stroke-width="8"/><path d="M16 74 12 27q21 6 31 34Z" fill="#40303b"/><path d="M84 74 88 27Q67 33 57 61Z" fill="#40303b"/><path d="M21 64 19 40q10 5 15 20Zm58 0 2-24q-10 5-15 20Z" fill="#ff93ad" stroke="none"/>`,
  viking:()=>`<path d="M22 60Q3 56 5 22q11 2 11 16 6 6 14 8Zm56 0q19-4 17-38-11 2-11 16-6 6-14 8Z" fill="#fff0cf"/><path d="M18 82q-2-44 32-46 34 2 32 46Z" fill="#a9b6c6"/><path d="M44 37h12v45H44Z" fill="#c98b3c"/><path d="M14 74h72v14H14Z" fill="#c98b3c"/><g fill="#ffe09a">${repetir(5,i=>`<circle cx="${22+i*14}" cy="81" r="3.2" stroke-width="2"/>`)}</g>${brilho('M26 66q1-15 11-21',.7)}`,
  flores:()=>`<path d="M10 72q40 20 80 0" fill="none" stroke="#3f8f4d" stroke-width="9"/>${repetir(5,i=>{const x=12+i*19,y=[68,76,79,76,68][i],c=['#ff7f9f','#ffd25a','#b58bff','#ff9a5a','#7fd0ff'][i];return `<g transform="translate(${x} ${y})">${repetir(5,j=>`<circle cx="${(9*Math.cos(j*1.257-1.57)).toFixed(1)}" cy="${(9*Math.sin(j*1.257-1.57)).toFixed(1)}" r="6.6" fill="${c}" stroke-width="2.6"/>`)}<circle r="5" fill="#fff3c0" stroke-width="2.2"/></g>`})}`,

  // ---------- Placas ----------
  letreiro:()=>`<rect x="8" y="12" width="84" height="76" rx="16" fill="#7c1a37"/><rect x="16" y="20" width="68" height="60" rx="10" fill="#4d0f24" stroke="#ffcf6e" stroke-width="2.6" stroke-dasharray="1 8"/>${estrela(50,51,24,'#ffd552')}${brilho('M18 24q2-5 8-5')}`,
  noar:()=>`<path d="M32 12V4m36 8V4" fill="none"/><rect x="5" y="14" width="90" height="62" rx="12" fill="#2a1220"/><rect class="brilha" x="12" y="21" width="76" height="48" rx="8" fill="#e5383f" stroke="#ffb0a8" stroke-width="2.6"/><text x="50" y="42" text-anchor="middle" font-family="Inter,system-ui" font-weight="900" font-size="17" fill="#fff" stroke="none">NO</text><text x="50" y="62" text-anchor="middle" font-family="Inter,system-ui" font-weight="900" font-size="21" fill="#fff" stroke="none">AR</text>`,
  coracao:()=>`<path d="M50 88C15 63 8 46 13 31c6-17 28-18 37-1 9-17 31-16 37 1 5 15-2 32-37 57Z" fill="#38122a"/><path class="brilha" d="M50 76C24 57 19 45 23 35c5-11 20-10 27 5 7-15 22-16 27-5 4 10-1 22-27 41Z" fill="none" stroke="#ff5c9b" stroke-width="7"/><path d="M50 76C24 57 19 45 23 35c5-11 20-10 27 5 7-15 22-16 27-5 4 10-1 22-27 41Z" fill="none" stroke="#ffe3ee" stroke-width="2"/>`,
  claquete:()=>`<rect x="9" y="38" width="82" height="52" rx="8" fill="#2d3040"/><path d="M9 38 6 24q-1-5 4-6l70-13q5-1 6 4l3 12Z" fill="#fff3dc"/><path d="M22 16l12 18m10-22 12 18m9-22 12 18" stroke="#2d3040" stroke-width="9"/><path d="M9 38 6 24q-1-5 4-6l70-13q5-1 6 4l3 12Z" fill="none"/><path d="M20 54h60M20 66h34M20 78h22" stroke="#aeb4cc" stroke-width="4"/><path d="M64 66l15 8-15 8Z" fill="#ff5c5c"/>`,

  // ---------- Pés da poltrona ----------
  camarote:()=>`<ellipse cx="50" cy="60" rx="45" ry="21" fill="#8b1636"/><ellipse cx="50" cy="55" rx="45" ry="21" fill="#c92c55"/><ellipse cx="50" cy="55" rx="35" ry="15" fill="#a81c42" stroke="#ffcd6b" stroke-width="3"/>${repetir(9,i=>`<path d="M${10+i*10} ${[71,75,78,80,80,80,78,75,71][i]}v7" stroke="#ffcd6b" stroke-width="3"/>`)}`,
  orbital:()=>`<ellipse class="brilha" cx="50" cy="56" rx="44" ry="18" fill="#5f46dd" fill-opacity=".35" stroke="#1d2b5e" stroke-width="11"/><ellipse cx="50" cy="56" rx="44" ry="18" fill="none" stroke="#7ff2ff" stroke-width="6"/><circle cx="20" cy="69" r="6" fill="#fff6a8"/><circle cx="82" cy="45" r="5" fill="#ff9ade"/>`,

  // ---------- Chegadas, reações e despedidas ----------
  portal:()=>`<ellipse cx="50" cy="50" rx="36" ry="45" fill="#4b1f8f"/><g class="gira"><path d="M50 14c22 4 28 30 14 46S26 68 28 50s20-18 24-6-8 14-10 8" fill="none" stroke="#c9a2ff" stroke-width="7"/><path d="M50 86c-22-4-28-30-14-46" fill="none" stroke="#7ff2ff" stroke-width="6"/></g>${estrela(16,18,8)}${estrela(86,78,9,'#ff9ade')}`,
  estrelato:()=>`<path d="M12 72 50 92l38-20-38-18Z" fill="#d9c7b4"/><path d="M50 57l7 9 12 1-9 6 2 10-12-5-12 5 2-10-9-6 12-1Z" fill="#ff7c93"/>${estrela(50,29,24)}${brilho('M44 18q3-4 6-6',.8)}<path d="M14 36l-8-5m13-14-5-8m72 27 8-5M81 17l5-8" stroke="#ffd552"/>`,
  aplauso:()=>`<path d="M50 5l10 11 14-5 4 14 15 2-3 15 10 11-12 9 2 15-15 1-6 14-14-6-13 9-8-13-15 2-1-15-14-7 7-13-7-13 14-6 1-15 15 2 7-13Z" fill="#ff5e78"/><text x="50" y="62" text-anchor="middle" font-family="Inter,system-ui" font-weight="900" font-size="32" fill="#fff" stroke="#3a1420" stroke-width="7" paint-order="stroke">BIS!</text>`,
  cometa:()=>`<path d="M8 92Q24 50 62 24l16 16Q52 76 8 92Z" fill="#7fd6ff"/><path d="M22 80Q36 52 64 32l7 8Q50 66 22 80Z" fill="#e4fbff" stroke="none"/>${estrela(72,29,25)}`,
  foguete:()=>`<path class="chama" d="M22 62Q4 72 6 95q23 0 32-17-10 4-16-1 2-8 0-15Z" fill="#ff9a3c"/><path d="M29 50Q14 48 8 62l18 4Zm21 21q2 15-12 21l-4-18Z" fill="#e5484d"/><path d="M26 64Q32 22 90 10 78 68 36 74Z" fill="#f4f6ff"/><path d="M72 15q9-4 18-5-1 9-5 18Z" fill="#e5484d"/><circle cx="60" cy="40" r="9" fill="#7fd6ff"/>${brilho('M36 58q7-17 20-26',.9)}`,

  // ---------- Vitória e derrota ----------
  chuva:()=>`${estrela(24,56,20,'#ffc23d')}${estrela(76,56,20,'#ffc23d')}${estrela(50,38,29)}<path d="M27 86h46" stroke="#ffd552" stroke-width="5"/>${brilho('M42 24q3-5 7-8',.8)}`,
  fogos:()=>`${repetir(10,i=>{const a=i*.628;return `<path d="M${(50+14*Math.cos(a)).toFixed(1)} ${(46+14*Math.sin(a)).toFixed(1)}L${(50+34*Math.cos(a)).toFixed(1)} ${(46+34*Math.sin(a)).toFixed(1)}" stroke="${['#ffc845','#ff6b7f','#79e0ff'][i%3]}" stroke-width="6"/><circle cx="${(50+42*Math.cos(a)).toFixed(1)}" cy="${(46+42*Math.sin(a)).toFixed(1)}" r="4" fill="${['#ffc845','#ff6b7f','#79e0ff'][i%3]}" stroke-width="2"/>`})}${estrela(50,46,12,'#fff3b8')}`,
  louros:()=>[1,-1].map(s=>`<g transform="translate(50 0) scale(${s} 1)"><path d="M4 90Q42 78 36 22" fill="none" stroke="#3f8f4d" stroke-width="5"/>${repetir(6,i=>`<ellipse cx="${[14,26,34,38,38,33][i]}" cy="${[84,74,61,47,33,19][i]}" rx="11" ry="5.5" fill="#6ccb63" transform="rotate(${[-62,-48,-20,0,20,42][i]} ${[14,26,34,38,38,33][i]} ${[84,74,61,47,33,19][i]})" stroke-width="2.8"/>`)}</g>`).join('')+estrela(50,50,17),
  taca:()=>`<path d="M26 20H8q0 27 24 30m42-30h18q0 27-24 30" fill="none" stroke="#7a4a10" stroke-width="11"/><path d="M26 20H8q0 27 24 30m42-30h18q0 27-24 30" fill="none" stroke="#ffcb45" stroke-width="5"/><path d="M23 9h54q2 47-27 51Q21 56 23 9Z" fill="#ffcb45"/><path d="M44 60h12v14H44Z" fill="#e6a52e"/><path d="M29 74h42l5 18H24Z" fill="#7d3b2a"/>${estrela(50,32,12,'#fff3b8')}${brilho('M31 17q0 16 5 25',.8)}`,
  fumaca:()=>`<path d="M26 74Q8 73 9 57q1-13 15-14 2-22 24-23 19 0 25 17 19-1 19 18 0 18-19 19Z" fill="#c9b7f5"/><path d="M36 50q4 4 8 0m13 0q4 4 8 0M44 63q7-6 13 0" fill="none"/><path d="M80 82q8-1 8 6t-8 6" fill="none" stroke="#c9b7f5" stroke-width="5"/>`,
  garoa:()=>`<path d="M25 60Q8 59 9 44q1-12 14-13 3-20 25-20 19 1 24 17 19-1 19 16 0 15-18 16Z" fill="#a9c6e6"/><path d="M36 38q4-4 8 0m13 0q4-4 8 0M45 49q6-5 11 0" fill="none"/><g class="pinga" stroke="#5db7ff" stroke-width="6"><path d="M28 71l-4 10m22-8-4 10m22-10-4 10m22-12-4 10"/></g>`,
  bandeira:()=>`<path d="M22 96V8" stroke="#3a1a16" stroke-width="9"/><path d="M22 94V10" stroke="#c98b4c" stroke-width="4"/><path class="tremula" d="M24 12q17-9 33 0t33-1v42q-17 9-33 1t-33 1Z" fill="#fff"/><path d="M44 30q3 3 6 0m13 0q3 3 6 0M51 43q6-5 12 0" fill="none"/>`,
  lapide:()=>`<path d="M20 90V42q0-32 30-32t30 32v48Z" fill="#a7adbd"/><path d="M28 84V43q0-24 22-24" fill="none" stroke="#fff" stroke-opacity=".5"/><text x="50" y="66" text-anchor="middle" font-family="Inter,system-ui" font-weight="900" font-size="40" fill="#3c4152" stroke="none">F</text><path d="M8 92q6-12 13-3 3-13 12-2 8-9 14 1 8-11 16-1 6-9 13 1 9-8 16 4Z" fill="#5cb35c"/>`,

  // ---------- Brincadeiras ----------
  cutucao:()=>`<path d="M4 38h20v36H4Z" fill="#e5484d"/><path d="M20 34h10v44H20Z" fill="#fff"/><path d="M30 40c6-9 14-12 22-12h36c9 0 9 14 0 14H62c7 1 7 11 0 12 6 1 5 10-1 11 4 2 3 9-3 9H42c-6 0-9-3-12-6Z" fill="#ffd2a6"/><path d="M62 42H50m12 12H50m11 11H50" fill="none"/>${brilho('M54 33h28',.8)}`,
  neve:()=>`<circle cx="52" cy="54" r="34" fill="#eef8ff"/><path d="M30 76q18 15 40 2 14-9 15-24" fill="none" stroke="#a9d2f2" stroke-width="7"/><circle cx="52" cy="54" r="34" fill="none"/><path d="M8 34h14m-7-7v14M20 10h10m-5-5v10" stroke="#9fdcff"/>${brilho('M32 40q6-9 15-11',1)}`,
  bigorna:()=>`<path d="M8 30h76q-2 18-24 21-2 12 8 19v8H28v-8q11-7 9-19Q14 49 8 30Z" fill="#66758c"/><path d="M8 30h76l-2 8H11Z" fill="#a9b8cc"/><path d="M22 78h54v11H22Z" fill="#4b586c"/>${brilho('M20 34h30',.8)}`,
  carimbo:()=>`<circle cx="50" cy="20" r="13" fill="#c9793a"/><path d="M42 30h16l4 28H38Z" fill="#c9793a"/><path d="M20 58h60v16H20Z" fill="#e8a05c"/><path d="M16 74h68v9H16Z" fill="#e5383b"/><path d="M12 93h76" stroke="#e5383b" stroke-width="5"/>${brilho('M43 15q4-5 9-4',1)}`,
  dinheiro:()=>`<g transform="rotate(-12 50 50)"><path d="M10 34h72v40H10Z" fill="#4fae62"/><path d="M16 28h72v40H16Z" fill="#7ddc8b"/><path d="M23 35h58v26H23Z" fill="none" stroke-width="2.4"/><circle cx="52" cy="48" r="10" fill="#eafbe9"/></g><circle cx="76" cy="76" r="14" fill="#ffd24d"/><path d="M76 69v14" stroke-width="4"/>`,
  oculos:()=>`<path d="M4 34h92v9h-6v9h-6v9h-6v6H62v-6h-6v-9h-6v-9h-3v9h-6v9h-6v6H19v-6h-6v-9H8v-9H4Z" fill="#17151f" stroke="#fff" stroke-width="3"/><path d="M18 45h6v6h6v6h-6v-6h-6Zm42 0h6v6h6v6h-6v-6h-6Z" fill="#fff" stroke="none"/>`,
  abducao:()=>`<path d="M36 52 18 94h64L64 52Z" fill="#9dffd6" fill-opacity=".75" stroke="none"/><path d="M32 34q2-22 18-22t18 22Z" fill="#c9f4ff"/><ellipse cx="50" cy="42" rx="42" ry="14" fill="#8a6bff"/><ellipse cx="50" cy="38" rx="30" ry="7" fill="#b9a5ff" stroke="none"/><g fill="#ffe27a" stroke-width="2.4"><circle cx="22" cy="44" r="4.500"/><circle cx="50" cy="50" r="4.500"/><circle cx="78" cy="44" r="4.500"/></g>`,
  aviao:()=>`<path d="M5 46 95 8 62 86 44 62Z" fill="#fff"/><path d="M95 8 44 62l-3 26 14-15" fill="#cfd9ee"/><path d="M95 8 44 62 5 46" fill="none"/><path d="M8 78q10-2 14-10M10 94q14-2 21-12" stroke="#8fc7ff" stroke-width="3" stroke-dasharray="4 7"/>`,
}
// Discos dos sons de presença: cor do rótulo e símbolo de cada um.
const discos={
  slack:['#5fd7a6','<path d="M43 40v20M57 40v20M40 43h20M40 57h20" stroke="#24382f" stroke-width="4"/>'],
  discord:['#8d98ff','<path d="M40 44q10-5 20 0l3 13q-5 5-8 3l-1-3h-8l-1 3q-3 2-8-3Z" fill="#1d2150" stroke="none"/>'],
  xp:['#62b7ff','<path d="M40 43l9-2v8h-9Zm11-2 9-2v10h-9ZM40 51h9v8l-9-2Zm11 0h9v10l-9-2Z" fill="#fff" stroke="none"/>'],
  boom:['#ff9a66','<path d="M50 38l4 7 8-2-3 7 5 6-8 1-2 7-6-5-8 2 3-7-5-6 8-1Z" fill="#fff3b8" stroke="none"/>'],
  bruh:['#d9a17a','<path d="M42 45h6m5 0h6M44 57h12" stroke="#40211a" stroke-width="4"/>'],
  arcade:['#7eeabf','<path d="M44 42h12v4h4v8h-5v-4H45v4h-5v-8h4Z" fill="#12372a" stroke="none"/>'],
  sinos:['#fac980','<path d="M42 56q3-3 3-9 1-6 5-6t5 6q0 6 3 9Zm6 3h4" fill="#6b3d0d" stroke="#6b3d0d" stroke-width="2.4"/>'],
  jazz:['#e99dff','<path d="M46 58V43l10-3v14" fill="none" stroke="#3d1550" stroke-width="3.6"/><circle cx="44" cy="58" r="3" fill="#3d1550" stroke="none"/><circle cx="54" cy="55" r="3" fill="#3d1550" stroke="none"/>'],
  ceu:['#b2a4ff','<path d="M54 39a11 11 0 1 0 7 15 9 9 0 0 1-7-15Z" fill="#fff" stroke="none"/>'],
}
function disco(id){
  const [quando,nome]=id.split('-'),[cor,simbolo]=discos[nome]
  const seta=quando==='entrada'?'M70 82h20m-8-8 8 8-8 8':'M90 82H70m8-8-8 8 8 8'
  return `<circle cx="50" cy="50" r="43" fill="#23202e"/><circle cx="50" cy="50" r="34" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/><circle cx="50" cy="50" r="27" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/><path d="M18 34Q26 18 42 13" stroke="#fff" stroke-opacity=".35" fill="none"/><circle cx="50" cy="50" r="19" fill="${cor}"/>${simbolo}<circle cx="80" cy="82" r="15" fill="${cor}"/><path d="${seta}" fill="none" stroke="#23202e" stroke-width="4"/>`
}
export const desenhados=Object.keys(desenhos)
export const temDesenho=id=>Object.hasOwn(desenhos,id)||/^(entrada|saida)-/.test(id)
const vida='<style>@keyframes a{50%{opacity:.45}}@keyframes b{to{transform:rotate(360deg)}}@keyframes c{0%,92%,100%{transform:none}96%{transform:scaleY(.1)}}@keyframes d{to{transform:translate(-3px,8px);opacity:0}}@keyframes e{50%{transform:skewY(3deg)}}@keyframes f{50%{transform:scale(.82)}}*{transform-box:fill-box;transform-origin:center}.brilha{animation:a 2.4s ease-in-out infinite}.luz{animation:a 1.1s steps(1) infinite}.gira{animation:b 7s linear infinite;transform-box:view-box}.piscar{animation:c 4.6s infinite}.pinga{animation:d 1.1s linear infinite}.tremula{animation:e 1.7s ease-in-out infinite}.chama{animation:f .32s ease-in-out infinite;transform-origin:100% 0}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>'
export function desenho(id){
  const miolo=Object.hasOwn(desenhos,id)?desenhos[id]():disco(id)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="-3 -3 106 106" stroke="#3a1a16" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">${/class="(?!corpo)/.test(miolo)?vida:''}${miolo}</svg>`
}
const imagens=new Map()
export function imagemDe(id){
  if(!imagens.has(id))imagens.set(id,'data:image/svg+xml,'+encodeURIComponent(desenho(id)).replace(/'/g,'%27'))
  return imagens.get(id)
}
