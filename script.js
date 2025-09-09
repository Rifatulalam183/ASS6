// Lightweight robust script with mock fallback for ass6
const API = {
  allPlants: 'https://openapi.programming-hero.com/api/plants',
  categories: 'https://openapi.programming-hero.com/api/categories',
  categoryById: (id) => `https://openapi.programming-hero.com/api/category/${id}`,
  plantById: (id) => `https://openapi.programming-hero.com/api/plant/${id}`,
};

const elems = {
  categoriesList: document.getElementById('categoriesList'),
  productsGrid: document.getElementById('productsGrid'),
  loadingIndicator: document.getElementById('loadingIndicator'),
  cartList: document.getElementById('cartList'),
  cartTotal: document.getElementById('cartTotal'),
  modal: document.getElementById('modal'),
  modalContent: document.getElementById('modalContent'),
  modalClose: document.getElementById('modalClose'),
  donorTrees: document.getElementById('donorTrees'),
  donationForm: document.getElementById('donationForm'),
  yearSpan: document.getElementById('year'),
  checkoutBtn: document.getElementById('checkoutBtn'),
  plantNowTop: document.getElementById('plantNowTop'),
};

let state = { categories: [], products: [], cart: {}, activeCategory: null };

function showLoading(){ if(elems.loadingIndicator) elems.loadingIndicator.classList.remove('hidden'); }
function hideLoading(){ if(elems.loadingIndicator) elems.loadingIndicator.classList.add('hidden'); }
function formatPrice(n){ return '$' + Number(n).toFixed(2); }
function genPrice(id){ return ((Number(id) % 20) + 8).toFixed(2); }

async function fetchJSON(url, timeout=8000){
  try{
    const controller = new AbortController();
    const id = setTimeout(()=>controller.abort(), timeout);
    const res = await fetch(url, {signal: controller.signal});
    clearTimeout(id);
    if(!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  }catch(e){ throw e; }
}

async function getWithFallback(url, mockPath){
  try{ return await fetchJSON(url,9000); } catch(e){ console.warn('Direct fetch failed', url, e); }
  try{ return await fetchJSON('https://api.allorigins.win/raw?url='+encodeURIComponent(url),9000); } catch(e){ console.warn('Proxy failed', e); }
  return await fetchJSON(mockPath,3000);
}

function extractArray(resp){
  if(!resp) return [];
  if(Array.isArray(resp)) return resp;
  if(resp.data){
    if(Array.isArray(resp.data)) return resp.data;
    if(Array.isArray(resp.data.data)) return resp.data.data;
    if(Array.isArray(resp.data.plants)) return resp.data.plants;
    if(Array.isArray(resp.data.categories)) return resp.data.categories;
  }
  if(Array.isArray(resp.plants)) return resp.plants;
  if(Array.isArray(resp.categories)) return resp.categories;
  return [];
}

function renderCategories(arr){
  if(!elems.categoriesList) return;
  elems.categoriesList.innerHTML = '';
  const allBtn = document.createElement('button'); allBtn.textContent='All Plants'; allBtn.className='cat-btn active';
  allBtn.onclick = ()=>{ setActive(null); loadAllPlants(); };
  elems.categoriesList.appendChild(allBtn);
  arr.forEach(c=>{
    const name = c.category || c.name || c.title || 'Category'; const id = c.id || c._id || c.category_id;
    const b = document.createElement('button'); b.textContent = name; b.className='cat-btn';
    b.onclick = ()=>{ setActive(c); loadPlantsByCategory(id); };
    elems.categoriesList.appendChild(b);
  });
}

function setActive(cat){ state.activeCategory = cat; document.querySelectorAll('.cat-btn').forEach(x=>x.classList.remove('active')); const buttons = Array.from(document.querySelectorAll('.cat-btn')); if(!cat){ if(buttons[0]) buttons[0].classList.add('active'); return; } const name = cat.name || cat.category || cat.title || ''; const match = buttons.find(b=>b.textContent.trim()===name); if(match) match.classList.add('active'); }

function renderProducts(arr){
  if(!elems.productsGrid) return;
  elems.productsGrid.innerHTML = '';
  if(!arr.length){ elems.productsGrid.innerHTML = '<div>No plants available.</div>'; return; }
  arr.forEach(p=>{
    const id = p.id || p._id || p.plant_id || String(Math.random()*100000|0);
    const name = p.name || p.plant_name || p.common_name || 'Plant';
    const img = p.image || p.img || p.image_url || (p.images && p.images[0]) || 'assets/placeholder.png';
    const desc = (p.description || p.about || p.short_description || '').toString().slice(0,120);
    const price = p.price || p.cost || genPrice(id);
    const card = document.createElement('div'); card.className='card';
    card.innerHTML = `<img src="${img}" alt="${name}" onerror="this.src='assets/placeholder.png'">
      <div class="title" data-id="${id}">${name}</div>
      <div class="desc">${desc}...</div>
      <div class="meta"><div class="cat">${p.category||''}</div><div class="price">${formatPrice(price)}</div></div>
      <button class="add" data-id="${id}" data-name="${name}" data-price="${price}">Add to Cart</button>`;
    elems.productsGrid.appendChild(card);
  });
  elems.productsGrid.querySelectorAll('.add').forEach(btn=>btn.addEventListener('click', e=>{
    const id=e.currentTarget.dataset.id, name=e.currentTarget.dataset.name, price=Number(e.currentTarget.dataset.price);
    addToCart({id,name,price});
  }));
  elems.productsGrid.querySelectorAll('.title').forEach(el=>{ el.style.cursor='pointer'; el.addEventListener('click', e=> openModal(e.currentTarget.dataset.id)); });
}

/* CART */
function addToCart({id,name,price}){ if(state.cart[id]) state.cart[id].qty += 1; else state.cart[id] = { item:{id,name,price}, qty:1 }; renderCart(); }
function removeFromCart(id){ delete state.cart[id]; renderCart(); }
function renderCart(){ if(!elems.cartList) return; elems.cartList.innerHTML=''; const entries = Object.values(state.cart); if(entries.length===0){ elems.cartList.textContent='Your cart is empty.'; elems.cartTotal.textContent='$0.00'; return; } let total=0; entries.forEach(({item,qty})=>{ const sub = item.price * qty; total += sub; const row = document.createElement('div'); row.className='cart-row'; row.innerHTML = `<div><strong>${item.name}</strong><div style="font-size:12px;color:#666">Qty: ${qty}</div></div><div style="text-align:right">${formatPrice(sub)} <button class="remove" data-id="${item.id}">❌</button></div>`; elems.cartList.appendChild(row); }); elems.cartTotal.textContent = formatPrice(total); elems.cartList.querySelectorAll('.remove').forEach(b=>b.addEventListener('click', e=> removeFromCart(e.currentTarget.dataset.id))); }

/* Modal */
async function openModal(id){ if(!elems.modal) return; elems.modal.classList.remove('hidden'); elems.modalContent.innerHTML = '<div>Loading...</div>'; try{ const j = await getWithFallback(API.plantById(id), 'assets/mock_plants.json'); const p = j.data || j || {}; const name = p.name || p.plant_name || 'Plant'; const img = p.image || p.images?.[0] || 'assets/placeholder.png'; const desc = p.description || p.about || 'No description available.'; const price = p.price || genPrice(id); elems.modalContent.innerHTML = `<div style="display:flex;gap:16px;flex-wrap:wrap;"><img src="${img}" style="width:320px;height:220px;object-fit:cover;border-radius:8px"><div style="flex:1"><h2>${name}</h2><div style="font-weight:800;margin-bottom:8px">${formatPrice(price)}</div><p style="color:#2c6b40">${desc}</p><div style="margin-top:12px;"><button id="modalAddBtn" class="btn primary">Add to Cart</button></div></div></div>`; const addBtn = document.getElementById('modalAddBtn'); if(addBtn) addBtn.addEventListener('click', ()=>{ addToCart({id,name,price}); closeModal(); }); }catch(err){ elems.modalContent.innerHTML = '<div style="color:#a00">Could not load details.</div>'; } }
function closeModal(){ if(elems.modal) elems.modal.classList.add('hidden'); if(elems.modalContent) elems.modalContent.innerHTML=''; }
document.addEventListener('click', (e)=>{ if(e.target && e.target.id==='modalBackdrop') closeModal(); });
if(elems.modalClose) elems.modalClose.addEventListener('click', closeModal);

/* Loaders */
async function loadCategories(){ showLoading(); try{ const j = await getWithFallback(API.categories, 'assets/mock_categories.json'); const arr = extractArray(j); state.categories = arr; renderCategories(arr); }catch(err){ console.error(err); } hideLoading(); }
async function loadAllPlants(){ showLoading(); try{ const j = await getWithFallback(API.allPlants, 'assets/mock_plants.json'); const arr = extractArray(j); state.products = arr; renderProducts(arr); }catch(err){ console.error(err); } hideLoading(); }
async function loadPlantsByCategory(id){ showLoading(); try{ const j = await getWithFallback(API.categoryById(id), 'assets/mock_plants.json'); const arr = extractArray(j); state.products = arr; renderProducts(arr); }catch(err){ console.error(err); } hideLoading(); }

async function getWithFallback(url, mockPath){ try{ return await fetchJSON(url,9000); }catch(e){ try{ return await fetchJSON('https://api.allorigins.win/raw?url='+encodeURIComponent(url),9000); }catch(e2){ return await fetchJSON(mockPath,3000); } } }
async function fetchJSON(url, timeout=8000){ const controller = new AbortController(); const id = setTimeout(()=>controller.abort(), timeout); const res = await fetch(url, {signal: controller.signal}); clearTimeout(id); if(!res.ok) throw new Error('HTTP '+res.status); return await res.json(); }
function extractArray(resp){ if(!resp) return []; if(Array.isArray(resp)) return resp; if(resp.data){ if(Array.isArray(resp.data)) return resp.data; if(Array.isArray(resp.data.data)) return resp.data.data; if(Array.isArray(resp.data.plants)) return resp.data.plants; if(Array.isArray(resp.data.categories)) return resp.data.categories; } if(Array.isArray(resp.plants)) return resp.plants; if(Array.isArray(resp.categories)) return resp.categories; return []; }

/* Donation form */
function setupDonationForm(){ if(elems.yearSpan) elems.yearSpan.textContent = new Date().getFullYear(); if(elems.donorTrees){ elems.donorTrees.innerHTML=''; for(let i=1;i<=10;i++){ const o=document.createElement('option'); o.value=i; o.textContent=i; elems.donorTrees.appendChild(o); } } if(elems.donationForm){ elems.donationForm.addEventListener('submit', (e)=>{ e.preventDefault(); alert('Thanks! We received your donation request.'); elems.donationForm.reset(); }); } }

/* Init */
document.addEventListener('DOMContentLoaded', ()=>{ setupDonationForm(); loadCategories(); loadAllPlants(); if(elems.plantNowTop) elems.plantNowTop.addEventListener('click', ()=>scrollToSection('plants')); if(elems.checkoutBtn) elems.checkoutBtn.addEventListener('click', ()=>{ alert('Demo donation processed.'); state.cart={}; renderCart(); }); });
function scrollToSection(id){ document.getElementById(id)?.scrollIntoView({behavior:'smooth'}); }










// script.js — final cleaned version for ass6

// const API = {
//   allPlants: 'https://openapi.programming-hero.com/api/plants',
//   categories: 'https://openapi.programming-hero.com/api/categories',
//   categoryById: id => `https://openapi.programming-hero.com/api/category/${id}`,
//   plantById: id => `https://openapi.programming-hero.com/api/plant/${id}`,
// };

// const elems = {
//   categoriesList: document.getElementById('categoriesList'),
//   productsGrid: document.getElementById('productsGrid'),
//   loadingIndicator: document.getElementById('loadingIndicator'),
//   cartList: document.getElementById('cartList'),
//   cartTotal: document.getElementById('cartTotal'),
//   modal: document.getElementById('modal'),
//   modalContent: document.getElementById('modalContent'),
//   modalClose: document.getElementById('modalClose'),
//   donorTrees: document.getElementById('donorTrees'),
//   donationForm: document.getElementById('donationForm'),
//   yearSpan: document.getElementById('year'),
//   checkoutBtn: document.getElementById('checkoutBtn'),
//   plantNowTop: document.getElementById('plantNowTop'),
// };

// let state = { categories: [], products: [], cart: {}, activeCategory: null };

// // ---------- Helpers ----------
// function showLoading(){ elems.loadingIndicator?.classList.remove('hidden'); }
// function hideLoading(){ elems.loadingIndicator?.classList.add('hidden'); }
// function formatPrice(n){ return '$' + Number(n).toFixed(2); }
// function genPrice(id){ return ((Number(id) % 20) + 8).toFixed(2); }

// async function fetchJSON(url, timeout=8000){
//   const controller = new AbortController();
//   const id = setTimeout(()=>controller.abort(), timeout);
//   const res = await fetch(url, {signal: controller.signal});
//   clearTimeout(id);
//   if(!res.ok) throw new Error('HTTP ' + res.status);
//   return await res.json();
// }

// async function getWithFallback(url, mockPath){
//   try{ return await fetchJSON(url,9000); } 
//   catch(e){ console.warn('Direct fetch failed:', e); }
//   try{ return await fetchJSON('https://api.allorigins.win/raw?url='+encodeURIComponent(url),9000); } 
//   catch(e){ console.warn('Proxy fetch failed:', e); }
//   if(mockPath) return await fetchJSON(mockPath,3000);
//   return {};
// }

// function extractArray(resp){
//   if(!resp) return [];
//   if(Array.isArray(resp)) return resp;
//   if(resp.data){
//     if(Array.isArray(resp.data)) return resp.data;
//     if(Array.isArray(resp.data.data)) return resp.data.data;
//     if(Array.isArray(resp.data.plants)) return resp.data.plants;
//     if(Array.isArray(resp.data.categories)) return resp.data.categories;
//   }
//   if(Array.isArray(resp.plants)) return resp.plants;
//   if(Array.isArray(resp.categories)) return resp.categories;
//   return [];
// }

// // ---------- Categories ----------
// function renderCategories(arr){
//   if(!elems.categoriesList) return;
//   elems.categoriesList.innerHTML = '';

//   // All button
//   const allBtn = document.createElement('button');
//   allBtn.textContent='All Plants';
//   allBtn.className='cat-btn active';
//   allBtn.onclick = ()=>{ setActive(null); loadAllPlants(); };
//   elems.categoriesList.appendChild(allBtn);

//   arr.forEach(c=>{
//     const name = c.category || c.name || 'Category';
//     const id = c.id || c._id || c.category_id;
//     const b = document.createElement('button');
//     b.textContent = name;
//     b.className='cat-btn';
//     b.onclick = ()=>{ setActive(c); loadPlantsByCategory(id); };
//     elems.categoriesList.appendChild(b);
//   });
// }

// function setActive(cat){
//   state.activeCategory = cat;
//   document.querySelectorAll('.cat-btn').forEach(x=>x.classList.remove('active'));
//   if(!cat){ document.querySelector('.cat-btn')?.classList.add('active'); return; }
//   const name = cat.name || cat.category || '';
//   const match = [...document.querySelectorAll('.cat-btn')].find(b=>b.textContent===name);
//   if(match) match.classList.add('active');
// }

// // ---------- Products ----------
// function renderProducts(arr){
//   if(!elems.productsGrid) return;
//   elems.productsGrid.innerHTML = '';
//   if(!arr.length){ elems.productsGrid.innerHTML = '<div>No plants available.</div>'; return; }

//   arr.forEach(p=>{
//     const id = p.id || p._id || p.plant_id || String(Math.random()*100000|0);
//     const name = p.name || p.plant_name || 'Plant';
//     const img = p.image || p.image_url || 'assets/placeholder.png';
//     const desc = (p.description || p.about || '').toString().slice(0,120);
//     const price = p.price || genPrice(id);

//     const card = document.createElement('div');
//     card.className='card';
//     card.innerHTML = `
//       <img src="${img}" alt="${name}" onerror="this.src='assets/placeholder.png'">
//       <div class="title" data-id="${id}">${name}</div>
//       <div class="desc">${desc}...</div>
//       <div class="meta"><div class="cat">${p.category||''}</div><div class="price">${formatPrice(price)}</div></div>
//       <button class="add" data-id="${id}" data-name="${name}" data-price="${price}">Add to Cart</button>`;
//     elems.productsGrid.appendChild(card);
//   });

//   // Add handlers
//   elems.productsGrid.querySelectorAll('.add').forEach(btn=>btn.addEventListener('click', e=>{
//     const {id,name,price} = e.currentTarget.dataset;
//     addToCart({id, name, price:Number(price)});
//   }));
//   elems.productsGrid.querySelectorAll('.title').forEach(el=>{
//     el.style.cursor='pointer'; 
//     el.addEventListener('click', e=> openModal(e.currentTarget.dataset.id));
//   });
// }

// // ---------- Cart ----------
// function addToCart({id,name,price}){
//   if(state.cart[id]) state.cart[id].qty += 1;
//   else state.cart[id] = { item:{id,name,price}, qty:1 };
//   renderCart();
// }
// function removeFromCart(id){ delete state.cart[id]; renderCart(); }
// function renderCart(){
//   if(!elems.cartList) return;
//   elems.cartList.innerHTML='';
//   const entries = Object.values(state.cart);
//   if(!entries.length){ elems.cartList.textContent='Your cart is empty.'; elems.cartTotal.textContent='$0.00'; return; }
//   let total=0;
//   entries.forEach(({item,qty})=>{
//     const sub = item.price*qty; total+=sub;
//     const row=document.createElement('div');
//     row.className='cart-row';
//     row.innerHTML = `<div><strong>${item.name}</strong><div style="font-size:12px;color:#666">Qty: ${qty}</div></div>
//       <div style="text-align:right">${formatPrice(sub)} <button class="remove" data-id="${item.id}">❌</button></div>`;
//     elems.cartList.appendChild(row);
//   });
//   elems.cartTotal.textContent = formatPrice(total);
//   elems.cartList.querySelectorAll('.remove').forEach(b=>b.addEventListener('click', e=>removeFromCart(e.currentTarget.dataset.id)));
// }

// // ---------- Modal ----------
// async function openModal(id){
//   elems.modal?.classList.remove('hidden');
//   elems.modalContent.innerHTML='<div>Loading...</div>';
//   try{
//     const j=await getWithFallback(API.plantById(id),'assets/mock_plants.json');
//     const p=j.data || j || {};
//     const name=p.name || 'Plant';
//     const img=p.image || 'assets/placeholder.png';
//     const desc=p.description || 'No description available.';
//     const price=p.price || genPrice(id);
//     elems.modalContent.innerHTML=`
//       <div style="display:flex;gap:16px;flex-wrap:wrap;">
//         <img src="${img}" style="width:320px;height:220px;object-fit:cover;border-radius:8px">
//         <div style="flex:1"><h2>${name}</h2><div style="font-weight:800;margin-bottom:8px">${formatPrice(price)}</div>
//         <p style="color:#2c6b40">${desc}</p>
//         <div style="margin-top:12px;"><button id="modalAddBtn" class="btn primary">Add to Cart</button></div>
//         </div></div>`;
//     document.getElementById('modalAddBtn').onclick=()=>{ addToCart({id,name,price}); closeModal(); };
//   }catch{ elems.modalContent.innerHTML='<div style="color:#a00">Could not load details.</div>'; }
// }
// function closeModal(){ elems.modal?.classList.add('hidden'); elems.modalContent.innerHTML=''; }
// elems.modalClose?.addEventListener('click', closeModal);
// document.addEventListener('click',e=>{ if(e.target.id==='modalBackdrop') closeModal(); });

// // ---------- Loaders ----------
// async function loadCategories(){
//   showLoading();
//   try{ const j=await getWithFallback(API.categories,'assets/mock_categories.json'); state.categories=extractArray(j); renderCategories(state.categories); }
//   catch(err){ console.error(err); }
//   hideLoading();
// }
// async function loadAllPlants(){
//   showLoading();
//   try{ const j=await getWithFallback(API.allPlants,'assets/mock_plants.json'); state.products=extractArray(j); renderProducts(state.products); }
//   catch(err){ console.error(err); }
//   hideLoading();
// }
// async function loadPlantsByCategory(id){
//   showLoading();
//   try{ const j=await getWithFallback(API.categoryById(id),'assets/mock_plants.json'); state.products=extractArray(j); renderProducts(state.products); }
//   catch(err){ console.error(err); }
//   hideLoading();
// }

// // ---------- Donation ----------
// function setupDonationForm(){
//   elems.yearSpan.textContent=new Date().getFullYear();
//   elems.donorTrees.innerHTML='';
//   for(let i=1;i<=10;i++){ const o=document.createElement('option'); o.value=i; o.textContent=i; elems.donorTrees.appendChild(o); }
//   elems.donationForm?.addEventListener('submit',e=>{
//     e.preventDefault(); alert('Thanks! We received your donation request.'); elems.donationForm.reset();
//   });
// }

// // ---------- Init ----------
// document.addEventListener('DOMContentLoaded',()=>{
//   setupDonationForm();
//   loadCategories();
//   loadAllPlants();
//   elems.plantNowTop?.addEventListener('click',()=>scrollToSection('plants'));
//   elems.checkoutBtn?.addEventListener('click',()=>{ alert('Demo donation processed.'); state.cart={}; renderCart(); });
// });

// function scrollToSection(id){ document.getElementById(id)?.scrollIntoView({behavior:'smooth'}); }
