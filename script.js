/* Final clean behavior
 - Single visible card (exact size A)
 - left: add, prev, next
 - right: color dots change current card accent
 - modal: add/edit
 - localStorage persistence
*/

const STORAGE = "perfect_stack_v1";

/* DOM */
const cardWrap = document.getElementById("cardWrap");
const btnAdd = document.getElementById("btnAdd");
const btnPrev = document.getElementById("btnPrev");
const btnNext = document.getElementById("btnNext");
const dots = document.querySelectorAll(".dot");
const modal = document.getElementById("modal");
const m_img = document.getElementById("m_img");
const m_name = document.getElementById("m_name");
const m_town = document.getElementById("m_town");
const m_purpose = document.getElementById("m_purpose");
const m_save = document.getElementById("m_save");
const m_cancel = document.getElementById("m_cancel");
const modalTitle = document.getElementById("modalTitle");

/* state */
let cards = [];   // newest at index 0
let idx = 0;      // current visible index (0 = newest)
let editingId = null;

/* helpers */
function uid(){ return Date.now().toString(36) + Math.random().toString(36,36).slice(2,6); }
function avatarFor(name){ return `https://ui-avatars.com/api/?name=${encodeURIComponent(name||'User')}&background=111&color=fff&rounded=true&size=128`; }
function esc(s){ if(!s) return ""; return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c])); }
function save(){ localStorage.setItem(STORAGE, JSON.stringify({cards, idx})); }
function load(){
  const raw = localStorage.getItem(STORAGE);
  if(!raw) return false;
  try{
    const obj = JSON.parse(raw);
    cards = obj.cards || [];
    idx = Math.min(Math.max(0, obj.idx || 0), Math.max(0, cards.length - 1));
    return true;
  }catch(e){ console.warn(e); return false; }
}

/* demo fallback */
function ensureDemo(){
  if(cards.length === 0){
    cards = [
      { id: uid(), img: '', name: 'Harsh', town: 'Bhopal', purpose: 'Call for Enquiry', category: 'No Rush', color: 'black' },
      { id: uid(), img: '', name: 'Lorine', town: 'Bhopal', purpose: 'Application for College', category: 'No Rush', color: 'purple' },
      { id: uid(), img: '', name: 'Fatima', town: 'Singapore', purpose: 'Bookings', category: 'Important', color: 'teal' }
    ];
    idx = 0;
    save();
  }
}

/* render single card */
function render(){
  cardWrap.innerHTML = '';
  if(cards.length === 0){
    cardWrap.innerHTML = '<div style="opacity:.6;padding:30px;text-align:center">No contacts yet. Click + to add.</div>';
    return;
  }
  const c = cards[idx];

  const card = document.createElement('div');
  card.className = 'card ' + (c.color ? 'color-' + c.color : 'color-black');

  card.innerHTML = `
    <div class="head">
      <img class="avatar" src="${c.img || avatarFor(c.name)}" onerror="this.src='${avatarFor(c.name)}'">
      <div style="flex:1">
        <h4 class="title">${esc(c.name)}</h4>
        <div class="small">${esc(c.purpose)}</div>
      </div>
    </div>

    <div class="row">
      <div>
        <div style="opacity:.7;font-size:13px">Home town</div>
        <div style="margin-top:6px">${esc(c.town)}</div>
      </div>
      <div>
        <div style="opacity:.7;font-size:13px">Category</div>
        <div style="margin-top:6px">${esc(c.category)}</div>
      </div>
    </div>

    <div class="actions">
      <button class="call-btn">Call</button>
      <button class="btn edit-btn">Edit</button>
      <button class="btn del-btn">Delete</button>
    </div>

    <div class="stack-layers" aria-hidden="true">
      <div class="layer l1"></div>
      <div class="layer l2"></div>
      <div class="layer l3"></div>
      <div class="layer l4"></div>
    </div>
  `;

  /* edit */
  card.querySelector('.edit-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    startEdit(c.id);
  });

  /* delete */
  card.querySelector('.del-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    if(confirm(`Delete ${c.name || 'this contact'}?`)){
      // remove current (idx)
      cards.splice(idx, 1);
      if(idx >= cards.length) idx = Math.max(0, cards.length - 1);
      save();
      render();
    }
  });

  /* call demo */
  card.querySelector('.call-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    alert('Calling ' + (c.name || 'contact') + '...');
  });

  cardWrap.appendChild(card);
}

/* navigation */
btnPrev.addEventListener('click', () => {
  if(cards.length === 0) return;
  idx = (idx - 1 + cards.length) % cards.length;
  save(); render();
});
btnNext.addEventListener('click', () => {
  if(cards.length === 0) return;
  idx = (idx + 1) % cards.length;
  save(); render();
});

/* color dots */
dots.forEach(d => d.addEventListener('click', () => {
  if(cards.length === 0) return;
  const color = d.dataset.color;
  cards[idx].color = color;
  save(); render();
}));

/* modal open for new */
btnAdd.addEventListener('click', () => {
  editingId = null;
  modalTitle.textContent = 'New Call';
  openModal();
  clearForm();
});

/* modal helpers */
function openModal(){
  modal.style.display = 'flex';
  modal.setAttribute('aria-hidden','false');
}
function closeModal(){
  modal.style.display = 'none';
  modal.setAttribute('aria-hidden','true');
}
m_cancel.addEventListener('click', (e) => { e.preventDefault(); closeModal(); });

/* save (create or update) */
m_save.addEventListener('click', (e) => {
  e.preventDefault();
  const img = m_img.value.trim();
  const name = m_name.value.trim();
  const town = m_town.value.trim();
  const purpose = m_purpose.value.trim();
  const catEl = document.querySelector('input[name="m_cat"]:checked');
  const category = catEl ? catEl.value : 'No Rush';

  if(!name){
    alert('Please enter a name.');
    return;
  }

  if(editingId){
    const i = cards.findIndex(c => c.id === editingId);
    if(i !== -1){
      cards[i].img = img;
      cards[i].name = name;
      cards[i].town = town;
      cards[i].purpose = purpose;
      cards[i].category = category;
    }
  } else {
    // create new on top (index 0) and set idx = 0 (visible)
    const newCard = { id: uid(), img, name, town, purpose, category, color: 'black' };
    cards.unshift(newCard);
    idx = 0;
  }

  save();
  render();
  closeModal();
});

/* start edit by id */
function startEdit(id){
  const i = cards.findIndex(c => c.id === id);
  if(i === -1) return;
  editingId = id;
  modalTitle.textContent = 'Edit Call';
  const obj = cards[i];
  m_img.value = obj.img || '';
  m_name.value = obj.name || '';
  m_town.value = obj.town || '';
  m_purpose.value = obj.purpose || '';
  const r = document.querySelector(`input[name="m_cat"][value="${obj.category}"]`);
  if(r) r.checked = true;
  openModal();
}

/* clear form */
function clearForm(){
  m_img.value = '';
  m_name.value = '';
  m_town.value = '';
  m_purpose.value = '';
  const def = document.querySelector('input[name="m_cat"][value="No Rush"]');
  if(def) def.checked = true;
}

/* click outside modal to close */
modal.addEventListener('click', (e) => { if(e.target === modal) closeModal(); });

/* keyboard: left/right for prev/next, esc to close modal */
document.addEventListener('keydown', (e) => {
  if(e.key === 'ArrowLeft') { if(cards.length) { idx = (idx - 1 + cards.length) % cards.length; save(); render(); } }
  if(e.key === 'ArrowRight'){ if(cards.length) { idx = (idx + 1) % cards.length; save(); render(); } }
  if(e.key === 'Escape') { if(modal.style.display === 'flex') closeModal(); }
});

/* init */
if(!load()){ cards = []; idx = 0; }
ensureDemo();
render();

/* expose for dev */
window._stack = { cards, save, load, render };
