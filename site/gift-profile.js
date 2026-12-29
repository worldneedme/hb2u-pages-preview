export const BIRTHDAY_TEMPLATE_YEAR = 2026;
const V = 1;
const birthdayWish = ['願你走向想去的遠方，', '回頭也總有一盞燈亮著。'];

function dateISO(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y,m,d] = s.split('-').map(Number);
  if(y<1901||y>BIRTHDAY_TEMPLATE_YEAR||m<1||m>12||d<1||d>31)return null;
  const actual = new Date(Date.UTC(y,m-1,d));
  return actual.getUTCFullYear()===y&&actual.getUTCMonth()===m-1&&actual.getUTCDate()===d ? [y,m,d] : null;
}
function normalizeName(name){
  if(typeof name!=='string'||name.length>150)return '';
  const n=name.normalize('NFC').trim().replace(/\s+/gu,' ');
  return n&&[...n].length<=50&&/^[\p{Script=Latin}\p{Mark} '’.-]+$/u.test(n)&&/\p{Script=Latin}/u.test(n)?n:'';
}
function celebrationDate(m,d){
  const year=BIRTHDAY_TEMPLATE_YEAR;
  // The v1 template treats leap birthdays in common years as March 1.
  return m===2&&d===29&&!dateISO(year+'-02-29') ? year+'-03-01' :
    [year,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
}
export function makeGiftProfile({englishName,birthDate},id){
  const name=normalizeName(englishName), date=dateISO(birthDate);
  if(!name||!date||typeof id!=='string'||!/^[a-f0-9]{24}$/.test(id))return null;
  const [birthYear,m,d]=date;
  return Object.freeze({v:V,id,englishName:name,birthDate,celebrationDate:celebrationDate(m,d),birthYear,
    age:BIRTHDAY_TEMPLATE_YEAR-birthYear,wish:Object.freeze([...birthdayWish])});
}
function bytes64(bytes){
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
export function createGiftFragment(values){
  const id=[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
  const p=makeGiftProfile(values,id);
  if(!p)return null;
  // Frozen v1 template, id and celebration date are deliberately independent of clock or later edits.
  const wire=JSON.stringify([p.v,p.id,p.englishName,p.birthDate,p.celebrationDate,...p.wish]);
  return '#gift='+bytes64(new TextEncoder().encode(wire));
}
export function parseGiftFragment(hash){
  const params=new URLSearchParams(hash.replace(/^#/,'')), tokens=params.getAll('gift');
  if(!tokens.length)return {kind:'none'};
  const tok=tokens[0];
  if(tokens.length!==1||Array.from(params).length!==1||tok.length>850||!/^[A-Za-z0-9_-]+$/.test(tok))return {kind:'invalid'};
  try {
    const base=tok.replace(/-/g,'+').replace(/_/g,'/');
    const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(base),c=>c.charCodeAt(0))));
    if(!Array.isArray(data)||data.length!==7||data[0]!==V)return {kind:'invalid'};
    const [,,englishName,birthDate,celebrate,line1,line2]=data;
    const profile=makeGiftProfile({englishName,birthDate},data[1]);
    if(!profile||profile.englishName!==englishName||profile.celebrationDate!==celebrate||
       line1!==profile.wish[0]||line2!==profile.wish[1])return {kind:'invalid'};
    return {kind:'valid',profile};
  } catch {return {kind:'invalid'};}
}
