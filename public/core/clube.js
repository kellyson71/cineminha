import {brincadeiras,sons as toquesLoja,vitorias,derrotas} from './catalogo-sala.js'
import {compor} from './sprites.js'
import {objetos, figura, vestir} from './poltronas.js'
import { consumo } from './consumo.js'
import { capas, arteDe } from './desafios.js'
import { avisos, trilhas } from './avisos.js'
import { RARIDADES, carteira, categorias, itens, nivel, resultado, trofeus } from './pipocas.js'
import { JOGOS } from './jogos.js'

export function criarClube({ me, el, loja, toast, chamar, rosto, som, teste, boneco, mao, amigos, equipou, testarItem, pararFala, resultadoLocal }) {
  let c = carteira(), chave, fila = Promise.resolve(), janela, aba = 'Conquistas', filtro = '', sincronizado = false
  const t = (tag, textContent) => el(tag, { textContent })
  const btn = (textContent, onclick, disabled = false) => el('button', { type:'button', textContent, onclick, disabled })
  const cache = () => 'pipocas.' + me.key
  const imagem = i => 'url("'+new URL('../assets/loja/'+i.id+'.svg',import.meta.url)+'")'
  const fundo = i => imagem(i)+' center/cover'
  const aro = i => imagem(i)+' center/100% 100% no-repeat'
  const ativo = tipo => itens.find(i => i.id === c.usando[tipo])
  const progresso = id => {
    const lista=trofeus.filter(t=>t.jogo===id)
    return lista.filter(t=>c.ganhos[t.id]).length+'/'+lista.length
  }
  let visual=''
  function pintar() {
    const ids=Object.values(c.usando).filter(id=>objetos.includes(id)).concat(c.compras.filter(id=>brincadeiras.includes(id)))
    if(visual!==ids.join(' ')){visual=ids.join(' ');equipou?.(ids)}
    document.querySelectorAll('.jogos-progresso span').forEach(s=>{ s.textContent=progresso(s.closest('[data-jogo]').dataset.jogo) })
    const g = ativo('Galeria'), m = ativo('Moldura')
    document.body.style.setProperty('--clube-fundo', g ? 'linear-gradient(#09091955,#090919dd),'+fundo(g) : '#0e0e12')
    document.body.classList.toggle('com-cenario',!!g)
    document.body.style.setProperty('--clube-aro', m ? aro(m) : 'none')
    document.body.classList.toggle('clube-aro', !!m)
    document.querySelectorAll('.clube-saldo').forEach(b => b.textContent = '🍿 ' + c.saldo)
    if (janela?.open) render()
  }
  function sincronizar(pedido) {
    if(sincronizado && pedido?.tipo==='sessao' && c.sessoes?.includes(pedido.modo+':'+pedido.id))return Promise.resolve()
    const k = me.key
    fila = fila.then(async () => {
      if (k !== me.key) return
      const res = await chamar(pedido)
      if (k !== me.key) return
      if(res?.erro){if(res.clube){c=res.clube;pintar()}return toast(res.erro)}
      sincronizado = !!res?.clube
      if (!sincronizado) {
        if (['fim','sessao'].includes(pedido?.tipo)) loja.set(cache()+'.fila', [...(loja.get(cache()+'.fila') || []), pedido].slice(-100))
        else if (pedido) toast('Sem conexão com a loja. Tente de novo.')
        pintar()
        return
      }
      const antes = c
      c = res.clube
      loja.set(cache(), c)
      pintar()
      if (!pedido) return
      if (!res.aplicado) {
        if (!['fim','sessao'].includes(pedido.tipo)) toast('Saldo ou coleção atualizados. Confira e tente de novo.')
        return
      }
      if(pedido.tipo==='presente')toast('Presente entregue na coleção!')
      const novos = trofeus.filter(t => c.ganhos[t.id] && !antes.ganhos[t.id])
      if (novos.length) comemorar(novos)
      else if (pedido.tipo === 'fim' && c.saldo > antes.saldo) toast('+' + (c.saldo - antes.saldo) + ' 🍿', 2600)
    }).catch(() => toast('Não foi possível atualizar as pipocas.'))
    return fila
  }
  function iniciar() {
    if (!me.key || chave === me.key) return
    chave = me.key
    c = loja.get(cache()) || carteira()
    pintar()
    sincronizar()
    const pendentes = loja.get(cache()+'.fila') || []
    loja.del(cache()+'.fila')
    pendentes.forEach(sincronizar)
  }
  const enviados = new Set()
  function premiar(jogo, v) {
    const p = resultado(jogo, v, me.key)
    if (!p) return
    const k = me.key + ':' + jogo + ':' + p.id
    if (enviados.has(k)) return
    enviados.add(k)
    if(!c.recentes.includes(jogo+":"+p.id))resultadoLocal?.(p.marcas,jogo)
    sincronizar(p)
  }
  let categoria='', selecionado
  const rotulos={'':'Tudo',Brincadeira:'Brincadeiras',SomEntrada:'Som de entrada',SomSaida:'Som de saída',Moldura:'Molduras',Galeria:'Fundos',Companhia:'Bichos',Lanche:'Lanches',Acessório:'Chapéus',Entrada:'Entradas',Poltrona:'Poltronas',Placa:'Placas',Reação:'Reações',Vitória:'Vitórias',Derrota:'Derrotas',Saída:'Saídas'}
  function amostra(i,previa=false) {
    if(objetos.includes(i.id)){
      const arte=el('div',{className:'vitrine-arte vitrine-objeto'})
      if(!previa)return el('div',{className:'vitrine-arte vitrine-objeto'},figura(i.id))
      const base=boneco?.()
      const modelo=el('div',{className:'cine-modelo'},base?el('img',{src:base,alt:''}):rosto())
      vestir(modelo,[...Object.entries(c.usando).filter(([tipo])=>tipo!==i.tipo && tipo!=='Entrada').map(([,id])=>id),i.id],true)
      if(base && i.tipo==='Lanche')compor(modelo,base,i.id==='milho'?'pipoca':'copo',mao())
      if(brincadeiras.includes(i.id)||toquesLoja.includes(i.id)||['Entrada','Vitória','Derrota','Saída','Reação'].includes(i.tipo))arte.append(figura(i.id))
      arte.append(modelo)
      return arte
    }
    if(i.tipo==='Galeria') return el('div',{className:'vitrine-arte paisagem',style:'background:'+fundo(i)})
    const foto=rosto()
    foto.classList.remove('clube-eu')
    return el('div',{className:'vitrine-arte retrato'},
      el('div',{className:'vitrine-aro',style:'--aro:'+aro(i)},foto))
  }
  function vitrine() {
    const acervo=aba==='Coleção'
    const todos=itens.filter(i=>!acervo || !i.preco || c.compras.includes(i.id))
    const semana=Math.floor(Date.now()/604800000)
    const destaques=[0,1,2].map(n=>itens[(semana*3+n)%itens.length])
    const lista=categoria==='semana'?destaques:todos.filter(i=>!categoria || categoria===i.tipo)
    const tipos=el('select',{ariaLabel:'Filtrar itens',className:'cine-tipos',onchange:e=>{categoria=e.target.value;selecionado=null;render()}})
    for(const [tipo,nome] of Object.entries(rotulos))tipos.append(el('option',{value:tipo,textContent:nome,selected:categoria===tipo}))
    if(!acervo)tipos.append(el('option',{value:'semana',textContent:'Da semana',selected:categoria==='semana'}))
    const grade=el('div',{className:'vitrine-grade'})
    const painel=el('aside',{className:'vitrine-previa'})
    const layout=el('div',{className:'vitrine'},
      el('div',{className:'vitrine-topo'},t('h3',acervo?'Minha coleção':'Loja de pipocas'),tipos),
      grade,painel)
    layout.firstChild.insertBefore(el('a',{href:'previas.html',target:'_blank',rel:'noopener',textContent:'Ver prévias ↗',className:'link-previas'}),tipos)
    if (!lista.length) {
      const mensagem=categoria==='Moldura'?'Você ainda não tem molduras.':categoria==='Galeria'?'Você ainda não tem fundos.':'Sua coleção ainda está vazia.'
      grade.classList.add('vitrine-vazia')
      grade.append(
        el('div',{className:'vitrine-cartazes',ariaHidden:'true'},
          ...['azul','saturno','templo'].map(id=>el('i',{style:'background:'+fundo({id})}))),
        t('h4',mensagem),
        t('p','Escolha uma companhia, um lanche ou um acessório para a sessão.'),
        btn('Explorar loja',()=>{aba='Loja';selecionado=null;render()}))
      painel.hidden=true
      return layout
    }
    function escolher(i) {
      pararFala?.()
      selecionado=i.id
      const brincar=brincadeiras.includes(i.id)
      for(const b of grade.children) b.setAttribute('aria-pressed',String(b.dataset.id===i.id))
      const possui=!i.preco||c.compras.includes(i.id), usando=ativo(i.tipo)===i
      const falta=i.preco-c.saldo
      const acao=btn(possui&&brincar?'Disponível nas reações':possui?(usando?'Remover':'Equipar'):falta>0?'Faltam '+falta+' pipocas':(brincar?'Comprar · ':'Comprar e equipar · ')+i.preco+' 🍿',()=>{
        acao.disabled=true
        sincronizar({tipo:possui?'equipar':'comprar',id:i.id}).finally(()=>{acao.disabled=false})
      },(brincar && possui) || !sincronizado || (!possui && falta>0))
      const detalhe=!sincronizado?'Conectando à loja…':possui?'Na sua coleção':falta>0?'Desbloqueie conquistas para ganhar pipocas.':'Após a compra você terá '+(-falta)+' pipocas.'
      painel.style.setProperty('--tinta',i.a)
      painel.replaceChildren(amostra(i,true),el('div',{className:'vitrine-info'},
        t('small',objetos.includes(i.id)?(rotulos[i.tipo]||i.tipo):i.tipo==='Galeria'?'Cenário da sala e da galeria':'Moldura animada de perfil'),
        t('h3',i.nome),
        t('p',i.efeito),
        acao,t('small',detalhe)))
      const testar=(nome,venceu)=>{
        const b=btn(nome,()=>testarItem(i.id,painel.firstChild,venceu))
        b.className='testar-item'
        acao.before(b)
      }
      if(i.tipo==='Companhia'){
        testar('Ouvir derrota',false)
        testar('Ouvir vitória',true)
      }else if([...brincadeiras,...toquesLoja,...vitorias,...derrotas].includes(i.id))testar(toquesLoja.includes(i.id)?'Ouvir som':'Ver em ação')
      const turma=amigos?.()||[]
      if(c.presentes?.[i.id])painel.lastChild.append(t('small','Presente de '+(turma.find(p=>p.id===c.presentes[i.id])?.nome || 'um amigo')))
      if(i.preco && !acervo && turma.length && sincronizado && falta<=0){
        const quem=el('select',{ariaLabel:'Quem vai receber?'},...turma.map(p=>el('option',{value:p.id,textContent:p.nome})))
        const enviar=btn('Enviar · '+i.preco+' 🍿',()=>{
          enviar.disabled=true
          sincronizar({tipo:'presente',para:quem.value,id:i.id}).finally(()=>{enviar.disabled=false})
        })
        painel.lastChild.append(el('details',{className:'cine-presente'},t('summary','Dar de presente'),quem,enviar))
      }
    }
    for (const i of lista) {
      const estado=ativo(i.tipo)===i?'✓ Em uso':!i.preco?'Grátis':c.compras.includes(i.id)?'Na coleção':i.preco+' 🍿'
      grade.append(el('button',{type:'button',className:'vitrine-card',style:'--tinta:'+i.a,onclick:()=>escolher(i)},
        amostra(i),el('div',{},t('b',i.nome),t('small',estado))))
      grade.lastChild.dataset.id=i.id
    }
    escolher(lista.find(i=>i.id===selecionado)||lista[0])
    return layout
  }
  const prog = lista => lista.filter(tr=>c.ganhos[tr.id]).length
  function arte(tr, visivel) {
    const especial=({presentes:'bilhete',turno:'coruja',camaleao:'mago',panelinha:'milho',virada:'ouro-real',festival:'bilhete',projecoes:'direcao',empates:'fantasma',seguidos:'gato',sextou:'refri'})[tr.stat]
    if(especial && (visivel || !tr.secreto)){
      const arte=figura(especial)
      arte.classList.add('distintivo')
      return arte
    }
    const n = !visivel && tr.secreto ? 34 : arteDe(tr)
    return el('i',{className:'distintivo'+(tr.teste?' especial':''),ariaHidden:'true',style:'background-position:'+(n%6)*20+'% '+Math.floor(n/6)*20+'%'})
  }
  const aviso = avisos({el,som,arte,loja,cache})
  const comemorar = novos => aviso.mostrar(novos)
  function trofeu(tr) {
    const data=c.ganhos[tr.id], oculto=tr.secreto && !data
    const n=data?tr.meta:Math.min(tr.meta,c.stats[tr.stat]||0)
    const estado=data?'Desbloqueada em '+new Date(data).toLocaleDateString('pt-BR'):oculto?'Secreta':n+' / '+tr.meta
    const rotulo=tr.jogo?JOGOS[tr.jogo].nome:categorias.find(x=>x.id===tr.cat)?.nome
    return el('article',{className:'feito '+tr.raridade+(data?' obtida':'')},
      arte(tr,data),el('div',{className:'feito-info'},
        el('small',{},rotulo, t('em',RARIDADES[tr.raridade])),
        t('b',oculto?'Conquista secreta':tr.nome.replace(': '+rotulo,'')),
        t('span',oculto?'Jogue para revelar essa conquista.':tr.desc),
        el('footer',{},t('small',estado),data||oculto?'':el('progress',{max:tr.meta,value:n,ariaLabel:tr.nome}),t('strong','+'+tr.premio+' XP')),
        teste?.controle(tr,!!data)))
  }
  const grupos = [
    ['','Todas',18],['cinema','Filmes e séries',13],['geral','Clube e amigos',12],
    ...Object.entries(capas).map(([id,n])=>[id,JOGOS[id].nome,n]),
  ]
  const listaDe = id => trofeus.filter(tr=>!id || (id==='geral' ? !tr.jogo && tr.cat!=='cinema' : tr.jogo===id || tr.cat===id))
  let status='Tudo', raridade='', opcoes=false
  function sons() {
    const silenciado=loja.get(cache()+'.som')===false
    const exemplos={steam:'comum',xbox:'incomum',ps4:'rara',diamante:'epica',platina:'lendaria'}
    return el('div',{className:'clube-sons'},
      el('div',{},t('b','Sons de conquista'),t('small','Sorteio sem repetição. Xbox rara e PS5 platina só nas épicas e lendárias.')),
      ...Object.entries(trilhas).map(([id,{nome}])=>{
        const exemplo=trofeus.find(tr=>tr.raridade===exemplos[id] && !tr.secreto)
        return btn('▶ '+nome,()=>aviso.mostrar([exemplo],id),silenciado)
      }),
      btn(silenciado?'Ativar som':'Silenciar',()=>{
        loja.set(cache()+'.som',silenciado)
        if (!silenciado) aviso.parar()
        render()
      }))
  }
  function salaTrofeus() {
    const nv=nivel(c), total=prog(trofeus)
    const topo=el('div',{className:'clube-topo'},
      el('small',{},'Nível '+nv.n+'  /  '+nv.titulo),
      el('h3',{},String(total),t('span',' de '+trofeus.length+' conquistas')),
      el('progress',{max:nv.ate,value:nv.de,ariaLabel:'Progresso do nível'}),
      t('span',nv.xp+' XP   ·   Faltam '+(nv.ate-nv.de)+' XP para o nível '+(nv.n+1)))
    const lateral=el('aside',{className:'clube-grupos',ariaLabel:'Categorias'})
    for (const [id,nome,n] of grupos) {
      const itens=listaDe(id)
      const b=el('button',{type:'button',onclick:()=>{filtro=id;status='Tudo';raridade='';render();janela.querySelector('.clube-lista').scrollTop=0}},
        arte({arte:n},true),t('span',nome),t('small',prog(itens)+'/'+itens.length))
      b.setAttribute('aria-pressed',String(filtro===id))
      lateral.append(b)
    }
    const seletor=el('select',{ariaLabel:'Filtrar conquistas',onchange:e=>{status=e.target.value;render();janela.querySelector('.clube-lista').scrollTop=0}},
      ...['Tudo','Desbloqueadas','Em progresso','Bloqueadas'].map(textContent=>el('option',{textContent})))
    seletor.value=status
    const tier=el('select',{ariaLabel:'Filtrar por raridade',onchange:e=>{
      raridade=e.target.value
      render()
      janela.querySelector('.clube-lista').scrollTop=0
    }},...Object.entries({'':'Raridade',...RARIDADES}).map(([value,textContent])=>el('option',{value,textContent})))
    tier.value=raridade
    const dados=listaDe(filtro).filter(tr=>!raridade || tr.raridade===raridade).filter(tr=>status==='Tudo'||(status==='Desbloqueadas'?c.ganhos[tr.id]:!c.ganhos[tr.id]&&(status==='Bloqueadas'||!tr.secreto&&c.stats[tr.stat]>0)))
    const progresso=t=>t.secreto?0:(c.stats[t.stat]||0)/t.meta
    dados.sort((a,b)=>(c.ganhos[b.id]||0)-(c.ganhos[a.id]||0)||progresso(b)-progresso(a))
    // Em uma conta nova, mostre a variedade do catálogo antes dos marcos cumulativos.
    dados.sort((a,b)=> {
      const ordem=t=>c.ganhos[t.id]||progresso(t)?0:t.teste?1+t.arte%3:t.cat==='cinema'?4:5
      return ordem(a)-ordem(b)
    })
    const lista=el('div',{className:'clube-lista'},...dados.map(trofeu))
    if (filtro==='cinema') lista.prepend(el('small',{className:'clube-regra',textContent:'Filmes e episódios identificados contam após 5 minutos de reprodução em primeiro plano.'}))
    if (!dados.length) lista.append(t('p','Nenhuma conquista nesse filtro.'))
    return [topo,el('div',{className:'clube-painel'},lateral,el('div',{className:'clube-miolo'},
      el('div',{className:'clube-sub'},t('h3',grupos.find(g=>g[0]===filtro)[1]),tier,seletor),lista))]
  }
  function dados(){
    const n=valor=>Number(valor||0).toLocaleString('pt-BR')
    const bloco=(titulo,...itens)=>el('section',{},t('h3',titulo),...itens)
    const linha=(rotulo,valor)=>el('div',{className:'dado-linha'},t('span',rotulo),t('strong',valor))
    const jogos=Object.entries(JOGOS).filter(([id])=>c.stats['n_'+id]).sort(([a],[b])=>c.stats['n_'+b]-c.stats['n_'+a])
    const grupos=Object.entries(consumo()).sort((a,b)=>b[1]-a[1])
    const recentes=(c.historico||[]).slice(0,6)
    return el('div',{className:'clube-dados'},
      el('div',{className:'dados-resumo'},...['partidas','vitorias','episodios','filmes'].map((k,i)=>
        el('div',{},t('strong',n(c.stats[k])),t('span',['Partidas','Vitórias','Episódios','Filmes'][i])))),
      bloco('Desempenho',linha('Derrotas',n(c.stats.derrotas)),linha('Sem vencedor',n(c.stats.neutras)),linha('Jogo','Vitórias / partidas'),
        ...jogos.map(([id,j])=>linha(j.nome,n(c.stats['v_'+id])+' / '+n(c.stats['n_'+id]))),
        ...(!jogos.length?[t('p','Termine uma partida para ver o placar.')]:[]),
        t('p','O Impostor conta por rodada. Partidas sem vencedor agora ficam separadas das derrotas.')),
      bloco('Últimos resultados',...recentes.map(r=>linha(JOGOS[r.jogo]?.nome||r.jogo,new Date(r.ts).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' · '+r.resultado)),
        t('p','Os totais incluem seu histórico anterior. A lista detalhada começa nesta atualização e guarda até 30 resultados.')),
      bloco('Cinema',linha('Séries diferentes',n(c.stats.series)),linha('Episódios avaliados',n(c.stats.criticas)),linha('Projeções',n(c.stats.projecoes)),
        t('p','O Clube conta cada filme ou episódio identificado após 5 minutos ativos com a aba visível. Usa identificadores sem o título. O diário da sala registra títulos e tempo de projeção separadamente.')),
      bloco('Redis neste navegador',linha('Comandos neste mês',n(grupos.reduce((a,g)=>a+g[1],0))),...grupos.map(([nome,q])=>linha(nome,n(q))),
        t('p','Estimativa local desde esta atualização. Soma comandos das respostas da API, sem conteúdo das mensagens. O mês vira em UTC. O uso da turma e a cobrança aparecem no Upstash.')))
  }
  function render() {
    pararFala?.()
    const topoGrade=janela.querySelector('.vitrine-grade')?.scrollTop || 0
    const atual=janela.querySelector('.clube-grupos')
    const y=atual?.scrollTop||0,x=atual?.scrollLeft||0, pos=janela.querySelector('.clube-lista')?.scrollTop||0
    const tabs=['Conquistas','Loja','Coleção','Dados'].map(nome=>{
      const b=btn(nome,()=>{aba=nome;categoria='';selecionado=null;render();janela.scrollTop=0})
      b.setAttribute('aria-pressed',String(aba===nome))
      return b
    })
    const config=btn('Efeitos',()=>{opcoes=!opcoes;render()})
    config.setAttribute('aria-expanded',String(opcoes))
    const fechar=btn('×',()=>janela.close())
    fechar.ariaLabel='Fechar'
    janela.replaceChildren(
      el('header',{},el('nav',{},...tabs),t('strong','🍿 '+c.saldo),config,fechar),
      ...(teste ? [teste.painel()] : []),
      ...(opcoes?[sons()]:[]),
      ...(aba==='Conquistas'?salaTrofeus():[aba==='Dados'?dados():vitrine()]))
    const lateral=janela.querySelector('.clube-grupos')
    aviso.mover()
    if(!lateral && aba!=='Dados') janela.querySelector('.vitrine-grade').scrollTop=topoGrade
    if(lateral){ lateral.scrollTop=y; lateral.scrollLeft=x; janela.querySelector('.clube-lista').scrollTop=pos }
  }
  function abrir(destino,tipo='') {
    if (janela?.open) return
    if (['Loja','Coleção','Conquistas'].includes(destino)) {
      aba=destino
      categoria=tipo
      selecionado=null
    }
    opcoes=false
    janela = el('dialog',{className:'clube', ariaLabel:'Clube da Pipoca'})
    janela.onclose = () => {pararFala?.();janela.remove()}
    ;(document.fullscreenElement || document.body).append(janela)
    render()
    janela.showModal()
    aviso.mover()
    sincronizar()
  }
  return { iniciar, abrir, premiar, progresso, ultimo:()=>c.historico?.[0], sessao: sincronizar, saldo:()=>c.saldo, comemorar }
}
