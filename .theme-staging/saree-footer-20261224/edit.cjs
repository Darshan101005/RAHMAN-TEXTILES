const fs=require('node:fs'),assert=require('node:assert/strict');
function edit(file,old,next){const source=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');assert(source.includes(old),file+' missing '+old.slice(0,80));fs.writeFileSync(file,source.replace(old,next));}
// Match visual order and keyboard order: the account, wishlist and cart group is first.
const header='sections/header.liquid';
let s=fs.readFileSync(header,'utf8').replace(/\r\n/g,'\n');
const start=s.indexOf('    <div class="header__icons'),end=s.indexOf('\n  </header>',start);
assert(start>0&&end>start);const icons=s.slice(start,end);
s=s.slice(0,start)+s.slice(end);
const insertion=s.indexOf('>\n',s.indexOf('<header class="header rt-store-header'))+2;assert(insertion>1);
s=s.slice(0,insertion)+icons+'\n'+s.slice(insertion);fs.writeFileSync(header,s);

const contact='sections/contact-form.liquid';
edit(contact,'<div class="rt-contact-layout"><aside>{% render \'rahman-brand\', mode: \'contact\' %}{% render \'rahman-brand\', mode: \'map\' %}</aside>','<div class="rt-contact-layout">');
edit(contact,'    </div></div>','    </div><aside class="rt-contact-sidebar">{% render \'rahman-brand\', mode: \'contact\', context: \'sidebar\' %}</aside></div>');

const landing='assets/rahman-landing.js';
s=fs.readFileSync(landing,'utf8').replace(/\r\n/g,'\n');
const actionStart=s.indexOf('          <div class="rl-header-actions">'),actionEnd=s.indexOf('\n',actionStart);
assert(actionStart>0&&actionEnd>actionStart);const actions=s.slice(actionStart,actionEnd);s=s.slice(0,actionStart)+s.slice(actionEnd);
const row='<div class="rl-header-row rl-container">';assert(s.includes(row));s=s.replace(row,row+'\n'+actions);
s=s.replace(/    person: '[^\n]*'/,"    person: '<circle cx=\"12\" cy=\"12\" r=\"9.5\"/><circle cx=\"12\" cy=\"8.8\" r=\"3\"/><path d=\"M5.2 18.4a7 7 0 0 1 13.6 0\"/>'");
fs.writeFileSync(landing,s);

// Replace the old pale footer CSS only; preserve sort/filter/announcement styles.
const css='assets/rahman-shell.css';s=fs.readFileSync(css,'utf8');
const footerStart=s.indexOf('.rt-site-footer{'),footerEnd=s.indexOf('/* All sort menus');assert(footerStart>0&&footerEnd>footerStart);
const replacement=fs.readFileSync('.theme-staging/saree-footer-20261224/footer-style.css','utf8');
s=s.slice(0,footerStart)+replacement+'\n'+s.slice(footerEnd);
// Old responsive rules for the previous footer must not override the new reference.
s=s.replace(/@media\(min-width:768px\) and \(max-width:1199px\)\{\.rt-site-services[^\n]*\}\n/,'');
s=s.replace(/\n \.rt-site-container\{[^\n]*\}[\s\S]*?\n rahman-sort\.rt-sort/, '\n rahman-sort.rt-sort');
fs.writeFileSync(css,s);
