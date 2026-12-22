// Poltronas no mesmo traço e na mesma perspectiva da cadeira que já vinha na arte dos bonecos.
// Quadro da cadeira original: 250 × 282 (poltrona-vazia.png). O desenho pode passar do quadro.
// "tras" fica atrás do corpo; "frente" cobre as costas e o lado mais próximo.
const T='#2a0a0c'
const g=(w,cor,miolo)=>`<g fill="none" stroke="${cor}" stroke-width="${w}">${miolo}</g>`
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')

// Contornos medidos na arte original
const ENC='M10 31Q12 22 20 16Q28 9 38 9Q92 9 128 20Q138 24 141 29Q155 60 160 109L160 201Q124 200 100 195L36 182Q30 180 28 174Q17 130 11 62Q9 42 10 31Z'
const FACE='M10 31Q12 27 22 25Q50 22 98 31Q111 35 118 40Q133 80 142 134Q143 172 149 201Q124 200 100 195L36 182Q30 180 28 174Q17 130 11 62Q9 42 10 31Z'
const LADO='M143 133Q143 170 149 197Q152 202 165 202Q172 201 190 192L216 180Q220 178 220 172Q223 140 221 114L166 128Z'
const LADOF='M143 133Q143 170 149 197Q152 202 167 201Q161 160 160 130Z'
const BRACO='M142 120Q144 115 160 109L210 91Q222 87 236 92Q240 95 241 104Q240 108 234 110L164 136Q150 135 144 133Q141 131 142 120Z'
const BRACOT='M144 117Q148 113 160 109L210 91Q222 87 236 92Q238 94 236 96L163 120Q154 121 144 117Z'
const ASSENTO='<path d="M214 134Q234 138 235 146Q237 156 234 167Q230 172 214 178Z"/>'
const PEFIXO='M50 178V233L34 240Q29 244 30 249Q38 255 50 253L88 234Q95 229 93 226Q88 221 78 223V178Z'
const PEFIXO2='M162 190V250L146 260Q141 264 143 268Q152 274 162 271L204 249Q211 243 208 240Q202 236 193 238V186Z'
const pesFixos=(cor,sombra)=>({
  tras:`<path d="${PEFIXO}" fill="${cor}"/>`+g(1.6,sombra,'<path d="M58 184v48"/>'),
  frente:`<path d="${PEFIXO2}" fill="${cor}"/>`+g(1.6,sombra,'<path d="M172 200v51"/>')
})
// Pés palito cônicos, de madeira ou latão
const pesPalito=(cor,ponta=cor)=>({
  tras:`<path d="M46 180l-7 62q4 4 9 1l14-60Z" fill="${cor}"/><path d="M40 230l-1 12q4 4 9 1l3-11Z" fill="${ponta}"/><path d="M196 178l10 46q5 2 8-1l-4-50Z" fill="${cor}"/>`,
  frente:`<path d="M158 196l2 68q5 4 10 0l8-68Z" fill="${cor}"/><path d="M159.500 250l.5 14q5 4 10 0l2-14Z" fill="${ponta}"/>`
})
const recorte=(id,d)=>`<clipPath id="${id}"><path d="${d}"/></clipPath>`
function classica({cor,claro,fundo,linha=T,pes,estampa='',detalhe='',costura=true,vivo}){
  const partes=[ENC,LADO,BRACO]
  const cost=costura?g(1.5,linha,'<path d="M18 29Q24 24 48 25Q96 28 114 37L119 41M121 38L133 29M124 54Q136 92 141 134M148 119L163 121L235 95M160 139Q161 170 167 196"/>'):''
  return {
    tras:`<g fill="${fundo}">${ASSENTO}</g>`+pes.tras,
    frente:pes.frente+`<defs>${recorte('e',ENC)}${recorte('l',LADO)}${recorte('b',BRACO)}</defs>
      <path d="${ENC}" fill="${cor}"/><g clip-path="url(#e)" stroke="none"><path d="M118 40Q133 80 142 134L149 204H170V20L128 20Q138 24 141 29L133 29Z" fill="${fundo}"/><path d="M8 33Q14 22 48 24Q96 28 118 41L141 29L130 6H20L4 16Z" fill="${claro}"/>${estampa}</g>${detalhe}
      ${vivo?g(2.6,vivo,'<path d="M18 29Q24 24 48 25Q96 28 118 40Q133 80 142 134L147 198"/>'):''}
      <path d="${ENC}" fill="none"/><path d="${LADO}" fill="${cor}"/><g clip-path="url(#l)" stroke="none"><path d="${LADOF}" fill="${fundo}"/>${estampa?`<g transform="translate(120 60)">${estampa}</g>`:''}</g><path d="${LADO}" fill="none"/>
      <path d="${BRACO}" fill="${fundo}"/><path d="${BRACOT}" fill="${claro}" stroke="none"/>${vivo?g(2,vivo,'<path d="M147 120L163 122L236 97"/>'):''}<path d="${BRACO}" fill="none"/>${vivo?'':cost}${vivo&&costura?g(1.5,linha,'<path d="M160 139Q161 170 167 196"/>'):''}`
  }
}
// Botões do capitonê com as dobras em losango
const capitone=(linha,brilho)=>{
  const P=[[34,58],[66,60],[98,66],[50,90],[83,94],[115,102],[40,122],[71,126],[104,133],[57,156],[91,162],[124,170]]
  const D='M10 34L34 58 50 28 66 60 84 30 98 66 114 40M34 58L50 90 66 60 83 94 98 66 115 102 126 72M34 58L16 88 40 122 50 90 71 126 83 94 104 133 115 102 136 128M40 122L26 150 57 156 40 122M57 156L71 126 91 162 104 133 124 170 140 150M57 156L44 184M57 156L76 190 91 162 108 196 124 170 142 200'
  return g(1.4,linha,`<path d="${D}"/>`)+P.map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="3.3" ry="3.6" fill="${linha}" stroke="none"/><ellipse cx="${x-.7}" cy="${y-.9}" rx="1.5" ry="1.4" fill="${brilho}" stroke="none"/>`).join('')
}
const manchas=(cor,lista)=>lista.map(([x,y,r,a])=>`<path transform="translate(${x} ${y}) rotate(${a}) scale(${r})" d="M-10-3Q-8-11 1-9 6-13 10-6 14 1 7 6 4 12-4 9-13 9-10-3Z" fill="${cor}"/>`).join('')
const oncas=(cor,miolo)=>rep(30,i=>{
  const l=Math.floor(i/5),x=18+(i%5)*27+(l%2)*13,y=36+l*29+(i%5)*3,a=(i*67)%360
  return `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="6.500" ry="5" fill="${miolo}"/><path d="M-8 1Q-8-7 0-7.500M3-7.500Q9-5 8 1M7 4Q2 9-5 6.500" fill="none" stroke="${cor}" stroke-width="3.600" stroke-linecap="round"/></g>`
})
const listras=(cor,xs)=>xs.map(([x,w])=>`<path d="M${x} 0H${x+w}L${x+w+22} 210H${x+18}Z" fill="${cor}"/>`).join('')
const metal=['#34302c','#17120f'], ouro=['#d9a441','#f4d58a'], madeira=['#b9793f','#8a5227']

function gamer({cor,base,claro,escuro,aro}){
  // Concha alta com abas, almofada de pescoço e base giratória
  const C='M22 -34Q26 -47 42 -50Q74 -54 102 -44Q114 -40 117 -28L121 6Q137 14 143 30Q154 62 158 108L158 200Q128 201 100 196L38 184Q29 180 27 172Q16 128 11 66Q8 40 13 22Q15 12 25 5Z'
  return {
    tras:`<path d="M122 206l58 24M122 206l-62 16M122 206l-22 40M122 206l74-6" stroke="${T}" stroke-width="13"/><path d="M122 206l58 24M122 206l-62 16M122 206l74-6" stroke="${aro}" stroke-width="7.500"/><g fill="#1a1719">${[[60,226],[196,205]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="8" ry="7"/>`).join('')}</g><g fill="${escuro}">${ASSENTO}</g>`,
    frente:`<path d="M112 192h24v24h-24Z" fill="#26232a"/><path d="M124 214L96 250M124 214L184 238" stroke="${T}" stroke-width="13"/><path d="M124 214L96 250M124 214L184 238" stroke="${aro}" stroke-width="7.500"/><g fill="#1a1719"><ellipse cx="94" cy="256" rx="9" ry="8"/><ellipse cx="187" cy="244" rx="9" ry="8"/></g>
      <defs>${recorte('e',C)}</defs><path d="${C}" fill="${base}"/><g clip-path="url(#e)" stroke="none"><path d="M121 6Q128 40 138 130L149 204H170V0Z" fill="${escuro}"/><path d="M4 0H30Q24 40 40 110L58 190H20L0 60Z" fill="${cor}"/><path d="M104 0H124Q134 60 142 140L148 204H122Q124 90 104 0Z" fill="${cor}"/><path d="M20 -36Q60 -56 118 -34L114 -52 40 -60Z" fill="${claro}"/></g>
      <path d="M44 -26Q70 -31 96 -22Q101 -20 102 -13L104 0Q104 5 98 5Q72 -3 47 1Q41 2 41 -4L40 -19Q40 -25 44 -26Z" fill="#141217"/>${g(1.500,cor,'<path d="M47 -19Q70 -24 95 -15"/>')}
      ${g(1.500,T,'<path d="M30 6Q26 44 42 110L60 188M104 6Q124 90 124 199M52 24Q76 20 98 30M55 60Q80 58 104 68M60 100Q86 100 112 110M67 142Q92 144 118 152"/>')}
      <path d="${C}" fill="none"/>
      <path d="M176 128l14-5 6 66-14 6Z" fill="#26232a"/><path d="M148 160Q184 168 222 146Q228 152 226 168Q224 180 214 184Q184 198 156 200Q147 184 148 160Z" fill="${base}"/><path d="M150 176Q186 184 226 162L225 170Q190 192 151 187Z" fill="${cor}" stroke="none"/><path d="M148 160Q184 168 222 146Q228 152 226 168Q224 180 214 184Q184 198 156 200Q147 184 148 160Z" fill="none"/>
      <path d="M146 119Q148 113 160 109L212 92Q226 88 238 94Q241 99 238 106L166 131Q152 131 147 128Q144 124 146 119Z" fill="#1c191f"/>${g(1.500,'#5b5563','<path d="M150 119L164 120L234 97"/>')}`
  }
}
function orelhuda({cor,claro,fundo,linha,pe}){
  // Bergère: encosto alto, orelhas, saia até perto do chão
  const C='M6 -8Q6 -34 30 -42Q74 -54 112 -40Q130 -32 134 -12Q142 10 146 34Q156 66 160 109L160 201Q124 200 100 195L36 184Q28 180 26 172Q14 120 8 58Z'
  return {
    tras:pesPalito(...pe).tras+`<path d="M128 -22Q152 -18 160 4Q166 34 158 62Q150 70 140 60Z" fill="${fundo}"/><g fill="${fundo}">${ASSENTO}</g>`,
    frente:pesPalito(...pe).frente+`<defs>${recorte('e',C)}</defs><path d="${C}" fill="${cor}"/><g clip-path="url(#e)" stroke="none"><path d="M116 -30Q124 40 142 134L149 204H175V-60Z" fill="${fundo}"/><path d="M0 -4Q10 -30 40 -32Q86 -38 118 -22L136 -14 120 -60H0Z" fill="${claro}"/></g>
      ${g(1.500,linha,'<path d="M12 -4Q18 -26 42 -28Q88 -34 115 -18Q124 40 141 134"/>')}<g fill="${ouro[0]}" stroke-width="1">${rep(16,i=>{const t=i/15,x=18+t*8+Math.pow(t,1.2)*4,y=2+t*168;return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2"/>`})}</g>
      <path d="${C}" fill="none"/>
      <path d="${LADO}" fill="${cor}"/><path d="${LADOF}" fill="${fundo}" stroke="none"/><path d="${LADO}" fill="none"/>
      <path d="M140 122Q139 106 154 104L208 88Q228 82 240 92Q246 101 238 111L168 138Q158 141 148 138Q141 134 140 122Z" fill="${claro}"/><path d="M140 122Q139 108 152 107Q166 108 167 124Q167 138 157 139Q141 137 140 122Z" fill="${cor}"/>${g(1.500,linha,'<path d="M146 122Q146 113 153 113Q160 115 160 123Q159 131 153 131Q148 129 148 124M160 143Q161 172 167 196"/>')}`
  }
}
const modelos={
  noir:()=>classica({cor:'#29262c',claro:'#403c45',fundo:'#1c191f',vivo:'#e8dcc4',pes:pesFixos(...metal)}),
  esmeralda:()=>classica({cor:'#1f6b52',claro:'#2f8a6b',fundo:'#17513f',pes:pesPalito(ouro[0],ouro[1])}),
  marinho:()=>classica({cor:'#27406e',claro:'#365690',fundo:'#1c3056',pes:pesPalito(ouro[0],ouro[1])}),
  blush:()=>classica({cor:'#e79bab',claro:'#f4b8c4',fundo:'#d27f92',linha:'#6d2b3a',pes:pesPalito(ouro[0],ouro[1])}),
  lavanda:()=>classica({cor:'#a48fd0',claro:'#bdabdf',fundo:'#8a74ba',linha:'#3a2458',pes:pesPalito('#f2ead9','#d9ccb2')}),
  capitone:()=>classica({cor:'#b06a35',claro:'#c98348',fundo:'#8f5226',costura:true,estampa:'',detalhe:capitone('#5b2c10','#d79a63'),pes:pesPalito(...madeira)}),
  vaquinha:()=>classica({cor:'#f6f1e7',claro:'#fffdf7',fundo:'#e4dccd',estampa:manchas('#2b2526',[[34,50,1.7,10],[92,44,1.3,80],[66,92,2,160],[118,98,1.5,30],[30,128,1.4,240],[96,150,1.8,100],[54,168,1.3,20],[132,160,1.3,200],[70,20,1.2,40]]),pes:pesPalito(...madeira)}),
  oncinha:()=>classica({cor:'#dda35a',claro:'#ecbd7c',fundo:'#c68a44',estampa:oncas('#4a2515','#b9742f'),pes:pesFixos(...metal)}),
  jeans:()=>classica({cor:'#4a6fa0',claro:'#5f86b8',fundo:'#3a5a86',linha:'#1c2c47',detalhe:`<path d="M42 78L104 86L110 146L80 160L50 140Z" fill="#54799f" stroke="#1c2c47" stroke-width="2"/>`+g(1.7,'#eba94e','<path stroke-dasharray="5 3" d="M46 82L100 89L106 143L80 155L54 137ZM46 92L101 99M50 112Q66 128 78 116Q90 108 106 122M20 33Q26 29 48 30Q94 33 113 42Q128 82 137 136L143 194"/>')+'<path d="M95 88l14 2 1 9-14-2Z" fill="#b5622d" stroke-width="1.600"/>',pes:pesFixos(...metal)}),
  camisa10:()=>classica({cor:'#f6cf2f',claro:'#1f8f4e',fundo:'#d9ae17',linha:'#4a3a05',detalhe:'<text transform="matrix(1 .11 .1 1 34 136)" font-family="Arial Black,Inter,sans-serif" font-weight="900" font-size="74" letter-spacing="-5" fill="#17713c" stroke="#0c3f20" stroke-width="2">10</text>',pes:pesFixos('#f3f3ef','#8b8b86')}),
  rubronegra:()=>classica({cor:'#c3202b',claro:'#c3202b',fundo:'#8f141d',estampa:'<g fill="#1a1618">'+rep(4,i=>`<path d="M-20 ${2+i*52}L170 ${26+i*52}V${52+i*52}L-20 ${28+i*52}Z"/>`)+'</g>',pes:pesFixos(...metal)}),
  alvinegra:()=>classica({cor:'#f7f5f1',claro:'#f7f5f1',fundo:'#dcd8d0',estampa:listras('#1c191b',[[2,15],[34,16],[66,16],[98,16],[128,14]]),pes:pesFixos(...metal)}),
  racer:()=>gamer({cor:'#e2323c',base:'#201d24',claro:'#3a3540',escuro:'#141217',aro:'#4d4855'}),
  streamer:()=>gamer({cor:'#f49ac1',base:'#fbf7f8',claro:'#ffffff',escuro:'#e6dbe0',aro:'#e9dfe4'}),
  puff:()=>{
    const C='M-8 238Q-24 190 -4 128Q6 62 30 24Q48 4 84 5Q128 7 146 40Q158 70 162 108Q184 98 206 95Q222 96 225 118Q232 190 220 232Q150 264 66 256Q8 254 -8 238Z'
    return {tras:'<path d="M74 8Q72 -14 92 -13Q110 -10 104 9" stroke-width="9"/><path d="M74 8Q72 -14 92 -13Q110 -10 104 9" stroke="#e8a33d" stroke-width="4"/><path d="M214 118Q236 120 236 146Q237 170 214 182Z" fill="#c98127"/>',
      frente:`<defs>${recorte('e',C)}</defs><path d="${C}" fill="#f0ab42"/><g clip-path="url(#e)" stroke="none"><path d="M96 0Q150 120 128 270H250V0Z" fill="#dd9331"/><path d="M162 108Q190 160 176 270H250V60Z" fill="#c98127"/><path d="M20 40Q50 6 90 10Q60 40 40 110Q10 100 20 40Z" fill="#f8c166"/><path d="M-20 226Q70 250 240 222V280H-30Z" fill="#c27a24" fill-opacity=".55"/></g>${g(1.6,'#6b3d0c','<path d="M86 8Q26 90 40 254M94 8Q152 110 130 258M162 108Q188 158 178 249M18 150Q26 156 28 168M58 196Q70 190 82 196M108 120Q118 118 124 126M196 128Q206 126 212 134"/>')}<path d="${C}" fill="none"/>`}
  },
  lounge:()=>{
    const enc='M20 -40Q70 -54 114 -39Q123 -34 128 -2Q76 -14 17 -5Q9 -9 12 -26Q14 -37 20 -40Z', costa='M12 5Q70 -7 131 7Q139 10 143 28Q155 66 157 106Q158 122 148 124Q90 112 30 120Q21 121 19 108Q8 50 7 16Q7 7 12 5Z'
    const banco='M30 132Q90 124 150 137Q188 138 214 124Q226 126 224 142Q222 168 206 176Q160 198 104 194Q50 188 34 170Q24 146 30 132Z', veio='#5a2f16', mad='#8d5530'
    return {tras:`<path d="M118 190L66 232M118 190L178 216" stroke-width="12"/><path d="M118 190L66 232M118 190L178 216" stroke="#8f929c" stroke-width="6.500"/><g fill="#1f1c22">${ASSENTO}</g>`,
      frente:`<path d="M108 186h24v36h-24Z" fill="#2b2930"/><path d="M120 222L74 252M120 222L186 246M120 222L132 262" stroke-width="13"/><path d="M120 222L74 252M120 222L186 246M120 222L132 262" stroke="#b9bcc6" stroke-width="7"/>
      <path d="M16 -46Q70 -62 120 -45Q134 -30 137 2Q152 40 164 108L224 118Q234 150 214 184Q160 206 100 202Q40 196 26 172Q4 60 2 2Q4 -34 16 -46Z" fill="#1f1c22"/>${g(1.500,'#4a4550','<path d="M126 -36Q134 -20 136 2M146 34Q156 70 160 108"/>')}
      ${[enc,costa,banco].map((d,i)=>`<defs>${recorte('m'+i,d)}</defs><path d="${d}" fill="${mad}"/><g clip-path="url(#m${i})" stroke="${veio}" stroke-width="1.200" stroke-opacity=".7">${[['M0 -32Q70 -46 130 -30M0 -24Q50 -30 72 -29 100 -29 130 -18M0 -12Q60 -26 130 -10'],['M0 22Q70 8 150 26M0 38Q40 30 76 34 110 38 150 48M0 56Q80 44 160 68M0 72Q50 66 84 72 120 80 160 86M0 92Q80 80 160 106'],['M20 146Q90 136 150 150 190 150 230 134M20 160Q90 150 152 164 190 162 230 148M30 176Q90 166 150 178 190 176 220 164']][i]}</g>`.replace('M0 -32','<path d="M0 -32').replace('M0 22','<path d="M0 22').replace('M20 146','<path d="M20 146').replace('</g>','"/></g>')+`<path d="${d}" fill="none"/>`).join('')}
      <path d="M144 118Q146 110 158 108L210 90Q230 86 239 96Q240 107 230 113L168 134Q154 136 147 130Q143 126 144 118Z" fill="#26232a"/>${g(1.500,'#5b5563','<path d="M150 119L165 121L234 98"/>')}`}
  },
  papai:()=>{
    const C='M0 26Q-4 0 24 -8Q80 -18 124 -4Q144 4 148 26Q160 62 163 108L163 204Q124 206 90 200L26 186Q14 180 14 164Q2 96 0 26Z',cor='#7b3f2a',cl='#96533a',es='#5f2e1d'
    const P='M138 122Q136 106 156 103L206 87Q234 80 243 96Q248 116 232 124L226 174Q222 190 204 194L170 210Q148 210 145 196Z'
    return {tras:`<g fill="${es}">${ASSENTO}</g><path d="M40 184v40h22v-36M196 180v36h14v-40" fill="#2b1f1a"/>`,
      frente:`<path d="M30 190Q100 212 168 208L212 190V214Q176 234 160 234Q90 230 32 212Z" fill="${es}"/><path d="M44 214v12h20v-8M160 232v12h20v-16" fill="#2b1f1a"/><defs>${recorte('e',C)}</defs><path d="${C}" fill="${cor}"/><g clip-path="url(#e)" stroke="none"><path d="M118 -20Q140 60 147 210H180V-20Z" fill="${es}"/><path d="M0 14Q60 -10 128 4L124 -20H-10ZM4 74Q64 58 132 74L130 62Q70 46 2 60ZM12 132Q72 118 142 134L140 122Q74 106 10 118Z" fill="${cl}"/></g>
      ${g(1.700,'#2f130a','<path d="M2 58Q66 44 131 62M10 116Q74 104 141 122M22 176Q82 170 147 184M124 0Q142 70 147 200M38 58Q42 66 40 74M94 56Q98 66 96 74M46 114Q50 122 48 130M104 114Q108 122 106 130"/>')}<path d="${C}" fill="none"/>
      <path d="${P}" fill="${cor}"/><path d="M142 118Q142 108 158 106L208 90Q232 84 240 96Q200 104 166 122Q150 128 142 118Z" fill="${cl}" stroke="none"/><path d="${P}" fill="none"/>${g(1.700,'#2f130a','<path d="M143 124Q152 132 168 126L236 104M166 130Q164 170 170 204"/>')}<path d="M194 146l22-9" stroke-width="9"/><path d="M194 146l22-9" stroke="#d9b98a" stroke-width="4.500"/><circle cx="193" cy="147" r="5.500" fill="#d9b98a"/>`}
  },
  boucle:()=>{
    const C='M4 44Q2 10 38 6Q104 0 136 20Q152 40 160 100Q186 88 216 84Q242 86 240 114Q236 168 212 184Q180 206 142 206Q62 204 32 190Q10 170 4 44Z'
    const nos=rep(110,i=>{const x=4+(i*61.8)%232,y=12+(i*i*7.3+i*29)%190;return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}q3-${3+i%3} 6 0" transform="rotate(${i*71%360} ${x.toFixed(1)} ${y.toFixed(1)})"/>`})
    return {tras:pesPalito(...madeira).tras+`<g fill="#d8cbb4">${ASSENTO}</g>`,frente:pesPalito(...madeira).frente+`<defs>${recorte('e',C)}</defs><path d="${C}" fill="#f3ebdc"/><g clip-path="url(#e)"><path d="M160 100Q172 140 164 210H250V60Z" fill="#e3d7c1" stroke="none"/><path d="M0 170Q100 200 240 160V220H0Z" fill="#d8cbb4" fill-opacity=".6" stroke="none"/><path d="M8 40Q14 14 44 12Q100 8 130 24Q80 22 40 34Q20 40 16 70Z" fill="#fffaf0" stroke="none"/><g stroke="#cdbfa5" stroke-width="1.400">${nos}</g></g>${g(1.600,'#8a7558','<path d="M160 100Q172 144 164 204"/>')}<path d="${C}" fill="none"/>`}
  },
  balanco:()=>{
    const m='#9a5f34',e='#74421f',c='#b97a47'
    const ripa=i=>{const x=30+i*20;return `<path d="M${x} ${20+i*3}Q${x+7} 90 ${x+16} ${184+i*3}h9Q${x+16} 90 ${x+10} ${21+i*3}Z" fill="${i%2?c:m}"/>`}
    return {tras:`<path d="M24 226Q100 262 232 214" stroke-width="11"/><path d="M24 226Q100 262 232 214" stroke="${e}" stroke-width="5.500"/><path d="M52 184l4 52M206 170l4 52" stroke-width="10"/><path d="M52 184l4 52M206 170l4 52" stroke="${e}" stroke-width="5"/><g fill="${e}">${ASSENTO}</g>`,
      frente:`<path d="M-2 246Q110 294 246 236" stroke-width="12"/><path d="M-2 246Q110 294 246 236" stroke="${m}" stroke-width="6.500"/><path d="M30 178l6 84M164 196l6 72" stroke-width="12"/><path d="M30 178l6 84M164 196l6 72" stroke="${m}" stroke-width="6.500"/>
      ${rep(5,ripa)}<path d="M10 20Q2 20 6 32L24 182Q30 188 38 183L20 26Q17 19 10 20Z" fill="${m}"/><path d="M130 22Q138 20 142 32L163 200Q156 206 148 202L128 34Q126 24 130 22Z" fill="${e}"/>
      <path d="M2 18Q10 -10 40 -6Q60 -22 88 -12Q104 -6 118 4Q142 4 146 30Q146 40 138 40Q70 22 14 32Q2 32 2 18Z" fill="${c}"/>${g(1.600,'#4c2810','<path d="M16 16Q66 0 130 22M58 4Q70 -4 84 4"/>')}
      <path d="M24 170Q90 172 160 188L216 168Q224 172 220 182L166 206Q90 200 28 190Q20 180 24 170Z" fill="${c}"/>
      <path d="M182 122l7 64M212 112l4 62" stroke-width="9"/><path d="M182 122l7 64M212 112l4 62" stroke="${m}" stroke-width="4"/><path d="M136 118Q136 108 160 107L214 89Q238 84 244 96Q246 106 232 110L166 130Q138 132 136 118Z" fill="${c}"/>
      <path d="M26 -4Q74 -18 120 2L133 96Q120 90 116 102 104 90 98 101 86 88 80 99 68 86 62 97 50 85 45 96 39 90 36 94Z" fill="#f2e3cb"/>${g(3.600,'#d9654f','<path d="M29 14Q76 0 123 21M34 60Q82 48 129 70"/>')}${g(3.600,'#4f9a94','<path d="M31 30Q78 16 125 38M35 76Q84 64 131 86"/>')}${g(3.600,'#e5b04b','<path d="M32 45Q80 32 127 54"/>')}<path d="M26 -4Q74 -18 120 2L133 96Q120 90 116 102 104 90 98 101 86 88 80 99 68 86 62 97 50 85 45 96 39 90 36 94Z" fill="none"/>`}
  },
  praia:()=>{
    const m='#c98a4d',e='#a2672f',C='M14 16Q72 14 134 28Q146 92 158 198Q96 192 32 180Q18 92 14 16Z'
    return {tras:`<path d="M196 176L66 252M44 176l24 60" stroke-width="12"/><path d="M196 176L66 252M44 176l24 60" stroke="${e}" stroke-width="6.500"/><g fill="#eadfc7">${ASSENTO}</g>`,
      frente:`<path d="M30 168L188 262M204 170L142 270" stroke-width="13"/><path d="M30 168L188 262M204 170L142 270" stroke="${m}" stroke-width="7.500"/><circle cx="160" cy="244" r="3.500" fill="#f4e4c0" stroke-width="1.600"/>
      <defs>${recorte('e',C)}</defs><path d="${C}" fill="#fbf6ea"/><g clip-path="url(#e)" stroke="none">${rep(4,i=>`<path d="M${10+i*35} 0H${27+i*35}Q${42+i*34} 110 ${50+i*35} 210H${32+i*35}Q${24+i*34} 100 ${10+i*35} 0Z" fill="#27a6a4"/>`)}<path d="M0 6Q70 4 150 20V34Q70 18 0 22Z" fill="#000" fill-opacity=".12"/><path d="M20 168Q90 172 170 190V210H20Z" fill="#000" fill-opacity=".12"/></g>${g(1.500,'#7c8a86','<path stroke-dasharray="4 3" d="M16 25Q72 22 134 37"/>')}<path d="${C}" fill="none"/>
      <path d="M8 6Q0 6 2 16L22 180Q26 188 36 184L16 14Q14 6 8 6Z" fill="${m}"/><path d="M132 18Q142 16 145 28L166 200Q160 206 150 202L128 28Q127 20 132 18Z" fill="${e}"/><path d="M0 8Q0 -2 12 -2Q80 -4 142 14Q152 18 148 28Q144 32 136 30Q74 14 10 18Q0 18 0 8Z" fill="${m}"/>
      <path d="M190 118l8 56" stroke-width="11"/><path d="M190 118l8 56" stroke="${m}" stroke-width="5.500"/><path d="M136 118Q136 108 160 107L214 89Q238 84 244 96Q246 106 232 110L166 130Q138 132 136 118Z" fill="${m}"/>${g(1.500,'#6e3f16','<path d="M150 118Q190 108 232 97"/>')}`}
  },
  bergere:()=>orelhuda({cor:'#2f5d50',claro:'#437a6a',fundo:'#23473d',linha:'#0f261f',pe:madeira}),
}
export const assentos=Object.keys(modelos)
export const QUADRO={x:-20,y:-70,w:290,h:350}
const svg=miolo=>`<svg xmlns="http://www.w3.org/2000/svg" width="${QUADRO.w*3}" height="${QUADRO.h*3}" viewBox="${QUADRO.x} ${QUADRO.y} ${QUADRO.w} ${QUADRO.h}" stroke="${T}" stroke-width="2.900" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">${miolo}</svg>`
const guarda=new Map()
export function assento(id){
  if(!guarda.has(id)){
    const m=modelos[id]()
    const url=x=>'data:image/svg+xml,'+encodeURIComponent(svg(x)).replace(/'/g,'%27')
    guarda.set(id,{tras:url(m.tras),frente:url(m.frente),inteira:url(m.tras+m.frente)})
  }
  return guarda.get(id)
}
export const desenhoAssento=id=>{const m=modelos[id]();return svg(m.tras+m.frente)}
