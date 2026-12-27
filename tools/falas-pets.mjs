// Lê tools/falas-pets.txt e escreve public/core/falas-pets.js. Rode depois de mudar uma fala: node tools/falas-pets.mjs
import {readFileSync,writeFileSync} from 'node:fs'
const pets={}, pausas={}
let pet
for(const linha of readFileSync(new URL('falas-pets.txt',import.meta.url),'utf8').split('\n')){
  if(linha.startsWith('== ')){pet=linha.slice(3).trim();pets[pet]=[];pausas[pet]=[];continue}
  if(!linha.trim()||linha.startsWith('#'))continue
  // A última pausa separa a preparação da graça: o balão só mostra o resto quando a voz chega lá.
  const corte=linha.search(/\[(long )?pause\](?!.*\[(long )?pause\])/)
  const limpa=s=>s.replace(/\[[^\]]*\]/g,' ').replace(/\s+/g,' ').trim()
  pets[pet].push(limpa(linha))
  pausas[pet].push(corte<0?0:limpa(linha.slice(0,corte)).length)
}
const n=new Set(Object.values(pets).map(l=>l.length))
if(n.size!==1)throw Error('Cada pet precisa do mesmo número de falas: '+Object.entries(pets).map(([p,l])=>p+' '+l.length))
const lista=o=>Object.entries(o).map(([p,l])=>`  ${p}:[\n${l.map(f=>'    '+JSON.stringify(f)).join(',\n')}\n  ]`).join(',\n')
const parte=(a,b)=>Object.fromEntries(Object.entries(pets).map(([p,l])=>[p,l.slice(a,b)]))
writeFileSync(new URL('../public/core/falas-pets.js',import.meta.url),`// Gerado por tools/falas-pets.mjs a partir de tools/falas-pets.txt. Não edite aqui.
// A posição de cada fala é o nome do MP3. Situações seguem a ordem de core/repertorio.js, a partir da 14.
export const falas={
${lista(parte(0,14))}
}
export const situacoes={
${lista(parte(14))}
}
// Onde a voz faz a pausa antes da graça (posição no texto; 0 é sem pausa).
export const pausas=${JSON.stringify(pausas)}
export function indicesFala(venceu,acido,pet){
  return venceu?(acido?[4,5,12,13]:[4,5,13]):acido?[2,3,6,7,8,9,10,11,0,1]:[0,1]
}
`)
console.log(Object.keys(pets).length+' pets, '+[...n][0]+' falas cada')
