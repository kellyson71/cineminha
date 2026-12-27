// Quando o pet comenta. A ordem é parte do nome do MP3 (a primeira situação é a 14): só acrescente no fim.
import {situacoes} from './falas-pets.js'
const cenas=[
  ['demora','Demorou na vez'],['faseRuim','Duas derrotas seguidas'],['virada','Vitória depois da seca'],['lag','“Foi lag”'],
  ['confia','“Confia”'],['ultima','“Só mais uma”'],['facil','“Foi fácil”'],['volta','Um amigo reconectou'],['tomate','Levou um tomate'],
  ['pergunta','Puxando papo com outro pet'],['resposta','Respondendo outro pet'],['embalo','Três vitórias seguidas'],
  ['desculpa','“Foi mal”'],['equipe','“Bora”'],['confiou','Disse “confia” e perdeu'],['zicou','Disse “foi fácil” e perdeu'],
  ['saideira','Disse “só mais uma” de novo'],['voltaAba','Voltou para a aba'],['brincaram','Levou uma brincadeira']
]
export const cenasPet=cenas.map(([id,nome],i)=>({
  id,nome,indice:14+i,linhas:Object.fromEntries(Object.entries(situacoes).map(([pet,l])=>[pet,l[i]]))
}))
export const cenaPet=Object.fromEntries(cenasPet.map(c=>[c.id,c]))
export const PALAVRAO=/\b(cu|caralho|porra|merda|bosta|puta|puto|foda|fuder|foder)\b/i
export function indiceCena(cena,pet,acido){
  const texto=cena?.linhas[pet]
  if(!texto)return
  if(!acido&&PALAVRAO.test(texto))return cena.id==='faseRuim'?1:undefined
  return cena.indice
}
