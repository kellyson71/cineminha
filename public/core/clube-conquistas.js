// Conquistas: visão geral, uma página por jogo e o histórico de partidas.
import {RARIDADES,nivel,trofeus} from './pipocas.js'
import {capas,arteDe} from './desafios.js'
import {JOGOS} from './jogos.js'
import {figura} from './poltronas.js'
import {consumo} from './consumo.js'

const peso={comum:0,incomum:1,rara:2,epica:3,lendaria:4}
const especiais={presentes:'bilhete',turno:'coruja',camaleao:'mago',panelinha:'milho',virada:'ouro-real',festival:'bilhete',projecoes:'direcao',empates:'fantasma',seguidos:'gato',sextou:'refri'}
export const listaDe=id=>trofeus.filter(tr=>!id||(id==='geral'?!tr.jogo&&tr.cat!=='cinema':tr.jogo===id||tr.cat===id))
export function criarArte(el){
  return function arteTrofeu(tr,visivel=true){
    const especial=especiais[tr.stat]
    if(especial&&(visivel||!tr.secreto)){
      const f=figura(especial)
      f.classList.add('distintivo')
      return f
    }
    const n=!visivel&&tr.secreto?34:arteDe(tr)
    return el('i',{className:'distintivo'+(tr.teste&&(visivel||!tr.secreto)?' especial':''),ariaHidden:'true',style:'background-position:'+(n%6)*20+'% '+Math.floor(n/6)*20+'%'})
  }
}
export function criarConquistas(pecas,loja,arteTrofeu){
  const {el,t,icone,btn,valor}=pecas
  const {conta,ir,render}=loja
  let filtro='Todas'
  const secoes=[['cinema','Filmes e séries','film'],['geral','Clube e amigos','users']]
  const nomeDe=id=>JOGOS[id]?.nome||secoes.find(s=>s[0]===id)?.[1]||'Conquistas'
  const feitas=lista=>lista.filter(tr=>conta().ganhos[tr.id]).length
  const quanto=tr=>Math.min(tr.meta,conta().stats[tr.stat]||0)
  const barra=(n,max,nome)=>el('progress',{max,value:n,ariaLabel:nome})
  const dia=ts=>new Date(ts).toLocaleDateString('pt-BR',{day:'numeric',month:'short'})
  const titulo=tr=>tr.jogo?tr.nome.replace(': '+JOGOS[tr.jogo].nome,''):tr.nome
  // Quem da turma já tem a conquista, com o rosto de cada um.
  function quemTem(tr){
    const turma=loja.turma(), quem=Object.entries(turma||{}).filter(([k,v])=>k!==loja.eu()&&v.ganhos.includes(tr.id)).map(([k])=>k)
    if(!quem.length)return ''
    return el('span',{className:'quem-tem',title:'Também têm: '+quem.map(loja.nomeDe).join(', ')},...quem.slice(0,4).map(k=>loja.retrato(k,22)),quem.length>4?t('small','+'+(quem.length-4)):'')
  }
  function linha(tr){
    const data=conta().ganhos[tr.id], oculta=tr.secreto&&!data, n=quanto(tr)
    const no=el('article',{className:'feito '+tr.raridade+(data?' obtida':'')},
      arteTrofeu(tr,!!data),
      el('div',{className:'feito__texto'},
        t('b',oculta?'Conquista secreta':titulo(tr)),
        t('span',oculta?'Continue jogando para descobrir.':tr.desc),
        !data&&!oculta&&tr.meta>1?el('div',{className:'feito__barra'},barra(n,tr.meta,tr.nome),t('small',n+' de '+tr.meta)):''),
      quemTem(tr),
      el('div',{className:'feito__lado'},t('em',RARIDADES[tr.raridade]),data?t('small',dia(data)):valor(tr.premio)),
      loja.teste?.controle(tr,!!data))
    no.dataset.id=tr.id
    return no
  }
  function cartaoJogo(id){
    const lista=listaDe(id), n=feitas(lista), j=JOGOS[id]
    return el('button',{type:'button',className:'jogo-prog'+(n===lista.length?' completo':''),onclick:()=>ir('Conquistas',id)},
      el('img',{src:j.capa,alt:'',loading:'lazy'}),el('span',{},t('b',j.nome),barra(n,lista.length,'Progresso em '+j.nome),t('small',n+' de '+lista.length)))
  }
  const ordemJogos=()=>Object.keys(capas).sort((a,b)=>feitas(listaDe(b))/listaDe(b).length-feitas(listaDe(a))/listaDe(a).length)
  function geral(){
    const c=conta(), nv=nivel(c), total=feitas(trofeus)
    const ultimas=trofeus.filter(x=>c.ganhos[x.id]).sort((a,b)=>c.ganhos[b.id]-c.ganhos[a.id]||peso[b.raridade]-peso[a.raridade]).slice(0,4)
    const quase=trofeus.filter(x=>!c.ganhos[x.id]&&!x.secreto&&quanto(x)>0).sort((a,b)=>quanto(b)/b.meta-quanto(a)/a.meta||b.premio-a.premio).slice(0,4)
    const raras=Object.keys(RARIDADES).reverse().map(r=>[r,trofeus.filter(x=>x.raridade===r)])
    const turma=Object.entries(loja.turma()||{}).sort((a,b)=>b[1].xp-a[1].xp)
    return [
      el('section',{className:'nivel'},
        el('div',{className:'nivel__n',ariaLabel:'Nível '+nv.n},t('small','Nível'),t('b',String(nv.n))),
        el('div',{className:'nivel__meio'},t('h2',nv.titulo),barra(nv.de,nv.ate,'Progresso do nível'),t('small','Faltam '+(nv.ate-nv.de)+' XP para o nível '+(nv.n+1))),
        el('dl',{className:'nivel__raras'},el('div',{className:'todas'},t('dd',total+'/'+trofeus.length),t('dt','Conquistas')),
          ...raras.map(([r,l])=>el('div',{className:r},t('dd',String(feitas(l))),t('dt',RARIDADES[r]))))),
      ultimas.length?el('section',{className:'fileira'},t('h3','Últimas que você ganhou'),el('div',{className:'recentes'},...ultimas.map(tr=>
        el('button',{type:'button',className:'recente '+tr.raridade,onclick:()=>loja.verConquista(tr)},arteTrofeu(tr),t('b',titulo(tr)),t('small',(tr.jogo?JOGOS[tr.jogo].nome+' · ':'')+dia(c.ganhos[tr.id])))))):
        el('div',{className:'vazio'},icone('trophy'),t('b','Sua primeira conquista vem com a primeira partida'),t('p','Termine um jogo com a turma ou assista a um filme até o fim.')),
      quase.length?el('section',{className:'fileira'},t('h3','Quase lá'),el('div',{className:'feitos'},...quase.map(linha))):'',
      el('section',{className:'fileira'},t('h3','Por jogo'),el('div',{className:'jogos-prog'},...ordemJogos().map(cartaoJogo))),
      turma.length>1?el('section',{className:'fileira'},t('h3','A turma'),el('ol',{className:'turma'},...turma.map(([k,v])=>
        el('li',{className:k===loja.eu()?'eu':''},loja.retrato(k,34),t('b',k===loja.eu()?'Você':loja.nomeDe(k)),t('span','Nível '+v.nivel),t('small',v.ganhos.length+(v.ganhos.length===1?' conquista':' conquistas')))))):''
    ]
  }
  function pagina(id){
    const c=conta(), lista=listaDe(id), n=feitas(lista), j=JOGOS[id]
    const filtros={Todas:lista,Faltam:lista.filter(x=>!c.ganhos[x.id]),Conquistadas:lista.filter(x=>c.ganhos[x.id])}
    const fatos=j?[[c.stats['n_'+id],'partidas'],[c.stats['v_'+id],'vitórias']]:id==='cinema'?[[c.stats.filmes,'filmes'],[c.stats.episodios,'episódios']]:[[c.stats.partidas,'partidas'],[c.stats.amigos,'pessoas na mesa']]
    const visiveis=filtros[filtro].slice().sort((a,b)=>(c.ganhos[b.id]||0)-(c.ganhos[a.id]||0)||quanto(b)/b.meta-quanto(a)/a.meta||peso[a.raridade]-peso[b.raridade])
    return [
      el('section',{className:'capa'+(j?'':' capa--sem')},j?el('img',{src:j.capa,alt:''}):icone(secoes.find(s=>s[0]===id)[2]),
        el('div',{},t('h2',nomeDe(id)),el('div',{className:'feito__barra'},barra(n,lista.length,'Progresso'),t('small',n+' de '+lista.length)),
          el('p',{},...fatos.map(([q,nome])=>el('span',{},t('b',Number(q||0).toLocaleString('pt-BR')),' '+nome)))),
        j&&loja.abrirJogo?btn('Jogar',()=>loja.abrirJogo(id),{classe:'bt--forte',ic:'play'}):''),
      el('div',{className:'segmento',role:'group',ariaLabel:'Filtrar conquistas'},...Object.entries(filtros).map(([nome,l])=>{
        const b=btn([nome,t('small',String(l.length))],()=>{filtro=nome;render()})
        b.ariaPressed=String(filtro===nome)
        return b
      })),
      id==='cinema'?t('p','Filmes e episódios identificados contam depois de 5 minutos com a sala aberta na tela.','apagado'):'',
      visiveis.length?el('div',{className:'feitos'},...visiveis.map(linha)):
        el('div',{className:'vazio'},icone('trophy'),t('b',filtro==='Faltam'?'Você já ganhou todas daqui':'Nenhuma conquista daqui ainda'))
    ]
  }
  function historico(){
    const c=conta(), n=v=>Number(v||0).toLocaleString('pt-BR')
    const jogados=Object.keys(JOGOS).filter(id=>c.stats['n_'+id]).sort((a,b)=>c.stats['n_'+b]-c.stats['n_'+a]), max=c.stats['n_'+jogados[0]]||1
    const uso=Object.entries(consumo()).sort((a,b)=>b[1]-a[1])
    const recentes=c.historico||[]
    const quando=ts=>new Date(ts).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' às '+new Date(ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
    return [
      el('dl',{className:'numeros'},...[['partidas','Partidas'],['vitorias','Vitórias'],['filmes','Filmes'],['episodios','Episódios']].map(([k,nome])=>el('div',{},t('dd',n(c.stats[k])),t('dt',nome)))),
      el('div',{className:'duas'},
        el('section',{className:'fileira'},t('h3','Últimas partidas'),recentes.length?el('ol',{className:'partidas'},...recentes.map(r=>
          el('li',{className:r.resultado==='vitória'?'venceu':r.resultado==='derrota'?'perdeu':''},el('img',{src:JOGOS[r.jogo]?.capa||'',alt:'',loading:'lazy'}),el('span',{},t('b',nomeDe(r.jogo)),t('small',quando(r.ts))),t('em',r.resultado==='vitória'?'Vitória':r.resultado==='derrota'?'Derrota':'Sem vencedor')))):
          t('p','As próximas partidas aparecem aqui, até as 30 mais recentes.','apagado')),
        el('section',{className:'fileira'},t('h3','O que você mais joga'),jogados.length?el('ol',{className:'mais-jogados'},...jogados.map(id=>
          el('li',{},el('span',{},t('b',JOGOS[id].nome),t('small',n(c.stats['v_'+id])+' de '+n(c.stats['n_'+id])+' vencidas')),barra(c.stats['n_'+id],max,'Partidas de '+JOGOS[id].nome)))):t('p','Termine uma partida para ver seus jogos.','apagado'))),
      el('details',{className:'uso'},t('summary','Uso do servidor neste navegador'),
        t('p',n(uso.reduce((a,g)=>a+g[1],0))+' comandos neste mês. É uma estimativa só deste navegador, sem conteúdo das mensagens.'),
        ...uso.map(([nome,q])=>el('div',{},t('span',nome),t('b',n(q)))))
    ]
  }
  return {
    lateral:secao=>[{id:'',nome:'Visão geral',ic:'trophy',ativo:!secao},
      ...secoes.map(([id,nome,ic])=>({id,nome,ic,ativo:secao===id,nota:feitas(listaDe(id))+'/'+listaDe(id).length})),
      {titulo:'Jogos'},...Object.keys(capas).sort((a,b)=>JOGOS[a].nome.localeCompare(JOGOS[b].nome)).map(id=>({id,nome:JOGOS[id].nome,capa:JOGOS[id].capa,ativo:secao===id,nota:feitas(listaDe(id))+'/'+listaDe(id).length}))],
    miolo:secao=>secao?pagina(secao):geral(),
    historico,
    progresso:id=>feitas(listaDe(id))+'/'+listaDe(id).length,
    limpar(){filtro='Todas'}
  }
}
