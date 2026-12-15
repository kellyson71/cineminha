import { capas, arteDe } from './desafios.js'
import { avisos, trilhas } from './avisos.js'
import { RARIDADES, carteira, categorias, itens, nivel, resultado, trofeus } from './pipocas.js'
import { JOGOS } from './jogos.js'

export function criarClube({ me, el, loja, toast, chamar, rosto, som, teste }) {
  let c = carteira(), chave, fila = Promise.resolve(), janela, aba = 'Conquistas', filtro = '', sincronizado = false
  const t = (tag, textContent) => el(tag, { textContent })
  const btn = (textContent, onclick, disabled = false) => el('button', { type:'button', textContent, onclick, disabled })
  const cache = () => 'pipocas.' + me.key
  const fundo = i => 'url("'+new URL('../assets/loja/'+i.id+'.svg',import.meta.url)+'") center/cover'
  function aro(i) {
    const cores={
      mel:'#ffe295,#b86620,#ffdf82,#fffae3,#e68d26,#ffe295',
      neon:'#fe3bc6 0 16%,#371034 16% 18%,#ffc3ef 18% 20%,#fd2376 20% 40%,#64136d 40% 43%,#fe3bc6 43% 50%',
      gelo:'#d4ffff,#03dbff,#576dff,#edbefd,#4fffd5,#d4ffff',
      eclipse:'#ff5723,#ffcd42 5%,#ff7122 8%,#951635 11%,#ff5723 14.2857%',
      cosmos:'#cbccff 0 2%,#8853ff 2% 9%,#392388 9% 11%,#89efff 11% 12.5%',
    }
    return 'repeating-conic-gradient(from 24deg,'+cores[i.id]+')'
  }
  const ativo = tipo => itens.find(i => i.id === c.usando[tipo])
  const progresso = id => {
    const lista=trofeus.filter(t=>t.jogo===id)
    return lista.filter(t=>c.ganhos[t.id]).length+'/'+lista.length
  }
  function pintar() {
    document.querySelectorAll('.jogos-progresso span').forEach(s=>{ s.textContent=progresso(s.closest('[data-jogo]').dataset.jogo) })
    const g = ativo('Galeria'), m = ativo('Moldura')
    document.body.style.setProperty('--clube-fundo', g ? 'linear-gradient(#09091955,#090919dd),'+fundo(g) : '#0e0e12')
    document.body.style.setProperty('--clube-aro', m ? aro(m) : 'none')
    document.body.classList.toggle('clube-aro', !!m)
    document.querySelectorAll('.clube-saldo').forEach(b => b.textContent = '🍿 ' + c.saldo)
    if (janela?.open) render()
  }
  function sincronizar(pedido) {
    const k = me.key
    fila = fila.then(async () => {
      if (k !== me.key) return
      const res = await chamar(pedido)
      if (k !== me.key) return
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
    sincronizar(p)
  }
  let categoria='', selecionado
  const rotulos={'':'Tudo',Moldura:'Molduras',Galeria:'Fundos'}
  function amostra(i) {
    if(i.tipo==='Galeria') return el('div',{className:'vitrine-arte paisagem',style:'background:'+fundo(i)})
    const foto=rosto()
    foto.classList.remove('clube-eu')
    return el('div',{className:'vitrine-arte retrato'},
      el('div',{className:'vitrine-aro',style:'--aro:'+aro(i)},foto))
  }
  function vitrine() {
    const acervo=aba==='Coleção'
    const todos=itens.filter(i=>!acervo || c.compras.includes(i.id))
    const lista=todos.filter(i=>!categoria || categoria===i.tipo)
    const filtros=el('div',{className:'vitrine-filtros'},...Object.entries(rotulos).map(([tipo,nome])=>{
      const b=btn(nome,()=>{categoria=tipo;selecionado=null;render()})
      b.setAttribute('aria-pressed',String(tipo===categoria))
      return b
    }))
    const grade=el('div',{className:'vitrine-grade'})
    const painel=el('aside',{className:'vitrine-previa'})
    const layout=el('div',{className:'vitrine'},
      el('div',{className:'vitrine-topo'},t('h3',acervo?'Minha coleção':'Loja de pipocas'),filtros),
      grade,painel)
    if (!lista.length) {
      grade.append(t('p','Nenhum item na coleção com esse filtro.'),btn('Explorar loja',()=>{aba='Loja';render()}))
      painel.hidden=true
      return layout
    }
    function escolher(i) {
      selecionado=i.id
      for(const b of grade.children) b.setAttribute('aria-pressed',String(b.dataset.id===i.id))
      const possui=c.compras.includes(i.id), usando=ativo(i.tipo)===i
      const falta=i.preco-c.saldo
      const acao=btn(possui?(usando?'Remover':'Equipar'):falta>0?'Faltam '+falta+' pipocas':'Comprar e equipar · '+i.preco+' 🍿',()=>{
        acao.disabled=true
        sincronizar({tipo:possui?'equipar':'comprar',id:i.id}).finally(()=>{acao.disabled=false})
      },!sincronizado || (!possui && falta>0))
      const detalhe=!sincronizado?'Conectando à loja…':possui?'Na sua coleção':falta>0?'Desbloqueie conquistas para ganhar pipocas.':'Após a compra você terá '+(-falta)+' pipocas.'
      painel.style.setProperty('--tinta',i.a)
      painel.replaceChildren(amostra(i),el('div',{className:'vitrine-info'},
        t('small',i.tipo==='Galeria'?'Fundo da galeria':'Moldura de perfil'),
        t('h3',i.nome),
        t('p',i.tipo==='Galeria'?'Personalize o fundo da sua página de jogos.':'Dê um toque de cor ao seu avatar no Cineminha.'),
        acao,t('small',detalhe)))
    }
    for (const i of lista) {
      const estado=ativo(i.tipo)===i?'✓ Em uso':c.compras.includes(i.id)?'Na coleção':i.preco+' 🍿'
      grade.append(el('button',{type:'button',className:'vitrine-card',style:'--tinta:'+i.a,onclick:()=>escolher(i)},
        amostra(i),el('div',{},t('b',i.nome),t('small',estado))))
      grade.lastChild.dataset.id=i.id
    }
    escolher(lista.find(i=>i.id===selecionado)||lista[0])
    return layout
  }
  const prog = lista => lista.filter(tr=>c.ganhos[tr.id]).length
  function arte(tr, visivel) {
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
  function render() {
    const topoGrade=janela.querySelector('.vitrine-grade')?.scrollTop || 0
    const atual=janela.querySelector('.clube-grupos')
    const y=atual?.scrollTop||0,x=atual?.scrollLeft||0, pos=janela.querySelector('.clube-lista')?.scrollTop||0
    const tabs=['Conquistas','Loja','Coleção'].map(nome=>{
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
      teste?.painel(),
      ...(opcoes?[sons()]:[]),
      ...(aba==='Conquistas'?salaTrofeus():[vitrine()]))
    const lateral=janela.querySelector('.clube-grupos')
    aviso.mover()
    if(!lateral) janela.querySelector('.vitrine-grade').scrollTop=topoGrade
    if(lateral){ lateral.scrollTop=y; lateral.scrollLeft=x; janela.querySelector('.clube-lista').scrollTop=pos }
  }
  function abrir() {
    if (janela?.open) return
    opcoes=false
    janela = el('dialog',{className:'clube', ariaLabel:'Clube da Pipoca'})
    janela.onclose = () => janela.remove()
    ;(document.fullscreenElement || document.body).append(janela)
    render()
    janela.showModal()
    aviso.mover()
    sincronizar()
  }
  return { iniciar, abrir, premiar, progresso, sessao: sincronizar, saldo:()=>c.saldo, comemorar }
}
