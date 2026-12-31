// Enhance the Series markup only when every required destination is available.
// Move real anchors so Midom keeps its click listeners and GitHub keeps its relative URLs.
const root = document.getElementById('series-app');
function enhance() {
  if (!root || root.querySelector('#primary')) return;
  const info = JSON.parse(document.getElementById('series-data').textContent);
  const hub = info.kind === 'hub';
  const header = root.querySelector('header');
  const main = root.querySelector('main');
  const footer = root.querySelector('footer');
  const article = document.querySelector('article');
  const library = !hub && info.title === 'Library';
  if (!header || !main || !footer || (!hub && !article)) return;

  const groups = [
    ['Biography', library ? [[88,'Biography']] : [[88,'Vidala'],[90,'Barry Neikrug'],[91,'Life & Art']]],
    ['Moscow Lineage', [[92,'Moscow Lineage'],[93,'Isadora Duncan'],[98,'Lily Dikovskaya']]],
    ['Art of the Dance', [[94,'American Spirit']]],
    ['Media & Press', [[89,'Gallery'],[96,'Video'],[95,'Press & Quotes']]],
    ['Library', [[97,'Library']]]
  ];
  const current = !hub && groups.flatMap(g => g[1]).find(([id,label]) =>
    (id === 88 ? 'Biography' : label) === info.title);
  const targets = {moscow:92, isadora:93, bio:88, library:97, memoir:99};
  const works = [99,100,101,102,103,104,105,106,107,108];
  const lookup = (node,id) => node.querySelector('a[href][data-series-target="'+id+'"]');
  const take = (node,id) => {
    const link = lookup(node,id);
    if (!link || !link.getAttribute('href')) throw new Error('Missing Series link '+id);
    return link;
  };
  const homeId = info.hub_workspace_id;
  const home = hub ? document.createElement('a') : take(header,homeId);
  const brand = hub ? home : take(footer,homeId);
  const mast = document.createElement('div');
  mast.className = 'mast';
  const toggle = document.createElement('button');
  toggle.className = 'menu';
  toggle.type = 'button';
  toggle.setAttribute('aria-label','Menu');
  toggle.setAttribute('aria-controls','primary');
  toggle.setAttribute('aria-expanded','false');
  toggle.innerHTML = '<svg width="26" height="22" viewBox="0 0 26 22" aria-hidden="true"><path d="M1 3H25M1 11H25M1 19H25" stroke="currentColor" stroke-width="2"/></svg>';
  const nav = document.createElement('nav');
  nav.id = 'primary';
  nav.setAttribute('aria-label','Main');

  // Validate the whole layout before changing any live node. Authoring labels may
  // differ from the stock Previous/Next labels. Only the current page is a span.
  const moves = [];
  const used = new Set([home,brand]);
  function reserve(node,id) {
    const link = take(node,id);
    if (used.has(link)) throw new Error('Duplicate Series link '+id);
    used.add(link);
    return link;
  }
  for (const [label,items] of groups) {
    let list = nav;
    if (label !== 'Library' && !(library && label === 'Biography')) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = label;
      list = document.createElement('div');
      details.append(summary,list);
      nav.append(details);
      details.addEventListener('toggle',() => {
        if (details.open) for (const other of nav.querySelectorAll('details')) {
          if (other !== details) other.open = false;
        }
      });
    }
    for (const [id,text] of items) {
      const slot = document.createElement('span');
      slot.textContent = text;
      list.append(slot);
      if (current && id === current[0]) slot.setAttribute('aria-current','page');
      else moves.push({slot, link:reserve(hub ? main : header,id)});
    }
  }
  const covers = [];
  const plates = [];
  if (article) {
    for (const slot of article.querySelectorAll('.jump')) {
      const key = [...slot.classList].find(c => c !== 'jump');
      const id = /^work\d+$/.test(key) ? works[Number(key.slice(4))-1] : targets[key];
      moves.push({slot,link:reserve(footer,id)});
    }
    const figures = article.querySelectorAll('.shelf figure');
    if (library && figures.length !== works.length) throw new Error('Incomplete shelf');
    figures.forEach((figure,i) => {
      const image = figure.querySelector('img');
      const label = figure.querySelector('strong')?.textContent;
      if (!image || !label) throw new Error('Incomplete cover');
      covers.push({figure,image,label,link:reserve(header,works[i])});
    });
    for (const f of article.querySelectorAll('.plate')) {
      const image = f.querySelector('img');
      if (image) plates.push({f,image});
    }
  }
  const title = main.querySelector('h1');
  const summary = main.querySelector('.series-summary');
  if (hub && (!title || !summary)) return;
  function openMenu(open) {
    toggle.setAttribute('aria-expanded',String(open));
    nav.classList.toggle('open',open);
  }
  toggle.onclick = () => openMenu(!nav.classList.contains('open'));
  nav.addEventListener('keydown',e => {
    const active = nav.querySelector('details[open]');
    if (e.key === 'Escape' && active) {
      e.stopPropagation();
      active.open = false;
      active.querySelector('summary').focus();
    }
  });

  // Retain the original nodes, including their event listeners, for rollback.
  const saved = new Map();
  function remember(node) {
    if (node && !saved.has(node)) saved.set(node,{
      children:[...node.childNodes], attrs:[...node.attributes].map(a=>[a.name,a.value])
    });
  }
  for (const node of [header,main,article?.parentElement,root]) remember(node);
  for (const link of used) { remember(link.parentElement); remember(link); }
  for (const {slot} of moves) remember(slot.parentElement);
  for (const {figure} of covers) remember(figure);
  try {
    if (hub) {
      home.href = '#series-app';
      brand.append(title,summary);
    } else {
      home.textContent = 'Home';
      nav.prepend(home);
      brand.innerHTML = '<span class="emblem" aria-hidden="true"><img src="../assets/vidala-banner.png" alt=""></span><span>VIDALA</span><span class="dash"> - </span><span class="sub">Isadora Duncan Dancer</span>';
    }
    brand.className = 'name';
    brand.setAttribute('aria-label','Vidala — Home');
    mast.append(brand,toggle);
    for (const {slot,link} of moves) {
      link.textContent = slot.textContent;
      slot.replaceWith(link);
    }
    for (const {figure,image,label,link} of covers) {
      link.replaceChildren(image);
      link.setAttribute('aria-label',label);
      figure.prepend(link);
    }
    if (article && (covers.length || article.querySelector('a[data-series-target]'))) root.append(article);
    header.replaceChildren(mast,nav);
    if (hub) main.hidden = true;
  } catch (err) {
    for (const [node,state] of saved) {
      while (node.firstChild) node.removeChild(node.firstChild);
      for (const child of state.children) node.appendChild(child);
      for (const name of node.getAttributeNames()) node.removeAttribute(name);
      for (const [name,value] of state.attrs) node.setAttribute(name,value);
    }
    throw err;
  }
  document.addEventListener('click',e => {
    if (!nav.contains(e.target)) for (const d of nav.querySelectorAll('details')) d.open = false;
  });
  header.addEventListener('keydown',e => {
    if (e.key === 'Escape') { openMenu(false); toggle.focus(); }
  });
  for (const {f,image} of plates) {
    image.tabIndex = 0;
    image.setAttribute('role','button');
    image.setAttribute('aria-pressed','false');
    const zoom = () => image.setAttribute('aria-pressed',String(f.classList.toggle('open')));
    image.addEventListener('click',zoom);
    image.addEventListener('keydown',e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoom(); }
    });
  }
}
function start() {
  try { enhance(); }
  catch (error) { console.warn('Keeping the original Series navigation.',error.message); }
}
if (root?.querySelector('header') || document.readyState === 'complete') start();
else document.addEventListener('DOMContentLoaded',start,{once:true});
