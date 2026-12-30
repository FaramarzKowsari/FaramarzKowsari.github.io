// Run with: node scripts/test_pinterest_save.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,'../books/pinterest-save.js'),'utf8');

class Element {
  constructor(tag, attrs={}) { this.tagName=tag; this.attrs={...attrs}; this.children=[]; this.parentElement=null; this.events={}; this.alt=attrs.alt||''; this.src=attrs.src||''; this.currentSrc=''; this.href=attrs.href||''; this.className=attrs.class||''; }
  get classList() { return {contains:n=>this.className.split(' ').includes(n)}; }
  getAttribute(k) { return this.attrs[k]??null; }
  hasAttribute(k) { return Object.hasOwn(this.attrs,k); }
  setAttribute(k,v) { this.attrs[k]=String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(k,fn) { this.events[k]=fn; }
  appendChild(el) { this.append(el); return el; }
  append(...nodes) { for(const n of nodes){ if(n.parentElement){n.parentElement.children.splice(n.parentElement.children.indexOf(n),1)} n.parentElement=this;this.children.push(n); } }
  before(el) { el.parentElement=this.parentElement; this.parentElement.children.splice(this.parentElement.children.indexOf(this),0,el); }
  after(el) { el.parentElement=this.parentElement; this.parentElement.children.splice(this.parentElement.children.indexOf(this)+1,0,el); }
  closest(selector) { assert.equal(selector,'a[href]'); let n=this;while(n){if(n.tagName==='a'&&n.href)return n;n=n.parentElement}return null; }
  all(tag) { return this.children.flatMap(n=>[...(n.tagName===tag?[n]:[]),...n.all(tag)]); }
}

function setup(slug, configs, opts={}) {
  const origin='https://faramarzkowsari.github.io';
  const pathname=opts.pathname || '/books/'+slug+'/';
  const url=origin+pathname;
  const body=new Element('body');
  const parent=new Element('div',{class:opts.gallery?'book-image-gallery-grid':''});
  body.append(parent);
  const images=configs.map(config=>{
    const link=new Element('a',{href:config.href||'https://play.google.com/store/books/details?id=BOOK',class:opts.gallery?'book-image-gallery-link':''});
    const img=new Element('img',config);
    parent.append(link);link.append(img);
    return {link,img};
  });
  const existingScript=opts.preload?new Element('script',{src:'https://assets.pinterest.com/js/pinit.js'}):null;
  if(existingScript)body.append(existingScript);
  const doc={
    readyState:'complete',body,
    querySelectorAll:s=>{assert.equal(s,'img');return images.map(x=>x.img)},
    querySelector:s=>s==='link[rel="canonical"]'?{href:url+'?foo=1#section'}:s.includes('pinit.js')?body.all('script').find(s=>s.src.includes('pinit.js')):null,
    createElement:t=>new Element(t)
  };
  const repins=[],opens=[];
  const window={PinUtils:{repin:id=>repins.push(id)},open:(...a)=>opens.push(a)};
  const sandbox={window,document:doc,location:{pathname,href:url,origin},URL};
  vm.runInNewContext(source,sandbox);
  return {images,body,parent,window,repins,opens,runAgain:()=>vm.runInNewContext(source,sandbox),url};
}
const known='https://i.pinimg.com/236x/4a/2a/32/4a2a32ccf3d54d02308e5a8115870fa5.jpg';
const unknown='https://i.pinimg.com/736x/aa/bb/cc/aabbcc0123456789aabbcc0123456789.jpg';
const mixed=setup('xauusd-scalping',[
  {src:known,alt:'London vs New York'},
  {src:unknown,alt:'Unknown'},
  {src:known,alt:'Excluded','data-pin-nopin':'true'},
  {src:'https://example.com/736x/4a/2a/32/4a2a32ccf3d54d02308e5a8115870fa5.jpg',alt:'Other host'},
  {src:known,alt:'Conflict','data-pin-id':'123'},
  {src:unknown,alt:'Curated manual ID','data-pin-id':'729512839688840999','data-pin-url':'https://example.com/original'}
]);
const [{link,img},unmatched,excluded,other,conflict,manual]=mixed.images;
assert.equal(img.getAttribute('data-pin-id'),'729512839688840320');
assert.equal(img.getAttribute('data-pin-url'),mixed.url);
assert.equal(img.getAttribute('data-pin-description'),'London vs New York');
assert.equal(link.href,'https://play.google.com/store/books/details?id=BOOK');
assert.equal(unmatched.img.getAttribute('data-pin-id'),null);
assert.equal(excluded.img.getAttribute('data-pin-url'),null);
assert.equal(other.img.getAttribute('data-pin-id'),null);
assert.equal(conflict.img.getAttribute('data-pin-id'),null);
assert.equal(manual.img.getAttribute('data-pin-url'),'https://example.com/original');
assert.equal(mixed.body.all('button').length,2);
const button=mixed.body.all('button')[0];
assert.equal(button.type,'button');
assert.equal(button.parentElement,link.parentElement);
assert.match(button.getAttribute('aria-label'),/Save original Pin/);
button.events.click();
assert.deepEqual(mixed.repins,['729512839688840320']);
mixed.window.PinUtils=undefined;
button.events.click();
assert.deepEqual(mixed.opens,[['https://www.pinterest.com/pin/729512839688840320/','_blank','noopener,noreferrer']]);
assert.equal(mixed.body.all('script').length,1);
mixed.runAgain();assert.equal(mixed.body.all('script').length,1);assert.equal(mixed.body.all('button').length,2);

const wrongBook=setup('smart-money-concepts',[{src:known}]);assert.equal(wrongBook.images[0].img.getAttribute('data-pin-id'),null);
const gallery=setup('options-trading-from-zero',[{src:'https://i.pinimg.com/1200x/90/c0/30/90c0302cbf9717acb1b205a23b759b25.jpg'}],{gallery:true,preload:true});
assert.equal(gallery.images[0].img.getAttribute('data-pin-id'),'729512839687766327');
assert.equal(gallery.parent.children.length,1);
assert.equal(gallery.parent.children[0].className,'books-pinterest-gallery-cell');
assert.equal(gallery.parent.children[0].children[0],gallery.images[0].link);
assert.equal(gallery.body.all('script').length,1);
const index=setup('xauusd-scalping',[{src:known}],{pathname:'/books/xauusd-scalping/index.html'});
assert.equal(index.images[0].img.getAttribute('data-pin-id'),'729512839688840320');
const privacy=setup('privacy-policy',[{src:known}]);
assert.equal(privacy.body.all('script').length,0);assert.equal(privacy.body.all('button').length,0);

// Verify every registry entry against the actual committed page and execute
// the same script for every known ID, including the Options gallery entries.
const registry = JSON.parse(source.match(/const pinIdsByBook = (\{[\s\S]*?\});/)[1]);
let mappingCount = 0;
const uniqueIds = new Set();
for (const [slug, entries] of Object.entries(registry)) {
  const html = fs.readFileSync(path.join(__dirname,'../books',slug,'index.html'),'utf8');
  for (const [cdnPath, id] of Object.entries(entries)) {
    assert.match(id,/^\d{1,25}$/);
    assert(!uniqueIds.has(id), `Duplicate Pin ID: ${id}`);
    uniqueIds.add(id);
    assert(html.includes('/'+cdnPath), `Mapping image missing on ${slug}: ${cdnPath}`);
    const imgUrl = 'https://i.pinimg.com/736x/'+cdnPath;
    const instance=setup(slug,[{src:imgUrl}]);
    assert.equal(instance.images[0].img.getAttribute('data-pin-id'),id);
    instance.body.all('button')[0].events.click();
    assert.deepEqual(instance.repins,[id]);
    mappingCount++;
  }
}
console.log(`PASS: ${mappingCount} registry mappings exist on their actual book pages and call repin with the exact string IDs.`);

console.log('PASS: original IDs, size variants, scope, purchase links, fallbacks, exclusions, duplicate script guard, gallery layout and privacy page.');


// Check every Pinterest-CDN image occurrence against the draft audit.
// The CSV fields are quoted; the selected ID is an empty field if unresolved.
const audit = fs.readFileSync(path.join(__dirname,'pinterest-image-audit.csv'),'utf8').trimEnd().split('\n').slice(1).map(line=>[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m=>m[1].replace(/""/g,'"')));
assert.equal(audit.length,2365);
const cdnAudit = audit.filter(r=>r[3]);
assert.equal(cdnAudit.length,792);
assert.equal(new Set(cdnAudit.map(r=>r[3])).size,783);
let selectedCount=0;
for(const [slug,page,url,key,candidates,prior,selected,status,destVerified] of cdnAudit){
  assert.equal(page,'books/'+slug+'/index.html');
  assert.equal(destVerified,'no');
  const result=setup(slug,[{src:url,alt:'Audit image'}]);
  assert.equal(result.images[0].img.getAttribute('data-pin-id'),selected||null,slug+' '+key);
  assert.equal(result.body.all('button').length,selected?1:0);
  if(selected){
    selectedCount++;
    assert.equal(registry[slug][key],selected);
    result.body.all('button')[0].events.click();
    assert.deepEqual(result.repins,[selected]);
    assert.equal(result.images[0].link.href,'https://play.google.com/store/books/details?id=BOOK');
  }
}
assert.equal(selectedCount,mappingCount);
console.log(`PASS: all ${cdnAudit.length} audited Pinterest image occurrences checked; ${selectedCount} draft IDs assigned and ${cdnAudit.length-selectedCount} unresolved left unassigned.`);
