"use strict";
// Shared by the private offline generator and the Azure timer. No solutions here.
const { randomInt } = require("node:crypto");
const DAY = 86400000;
const id = t => new Date(t).toISOString().slice(0, 10);
const nextDay = date => id(Date.parse(date) + DAY);
const endOfMonth = date => id(Date.UTC(+date.slice(0,4), +date.slice(5,7), 0));

function eligibleFrom(date) {
  // 29 February rolls forward to 1 March in a non-leap anniversary year.
  const d = new Date(date);
  return id(d.setUTCFullYear(d.getUTCFullYear() + 6));
}

function easter(year) {
  const f = Math.floor, a = year % 19, b = f(year / 100), c = year % 100;
  const h = (19*a + b - f(b/4) - f((b-f((b+8)/25)+1)/3) + 15) % 30;
  const l = (32 + 2*(b%4) + 2*f(c/4) - h - c%4) % 7;
  const n = h + l - 7*f((a + 11*h + 22*l)/451) + 114;
  return id(Date.UTC(year, f(n/31)-1, n%31+1));
}

function events(date) {
  const delta = (Date.parse(date) - Date.parse(easter(+date.slice(0,4)))) / DAY;
  const movable = { "-47":"carnevale", "-7":"palme", 0:"pasqua", 1:"pasquetta" };
  const names = [date.slice(5)];
  if (movable[delta]) names.push(movable[delta]);
  if (date.slice(5,7)==="05" && +date.slice(8)>=8 && +date.slice(8)<=14 &&
      new Date(date).getUTCDay()===0) names.push("mamma");
  return names;
}

function checkCatalog(catalog, allowed) {
  const words = new Set(catalog.words);
  if (!words.size || words.size !== catalog.words.length ||
      [...words].some(w => !/^[a-z]{4,6}$/.test(w) || (allowed && !allowed.has(w)))) {
    throw Error("Invalid private vocabulary");
  }
  for (const list of Object.values(catalog.themes)) {
    if (!Array.isArray(list) || list.some(w => !words.has(w))) throw Error("Invalid theme");
  }
}

function shuffle(items, random) {
  for (let i=items.length-1; i>0; i--) {
    const j=random(i+1);
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}

// Cumulative quotas avoid rounding drift between months, including leap years.
function quotas(date) {
  const n = (Date.parse(date) - Date.parse(date.slice(0,4)+"-01-01")) / DAY + 1;
  return [Math.round(n*.25), Math.round(n*.20), Math.round(n*.30)];
}

function generate(catalog, history, start, days, random=randomInt) {
  checkCatalog(catalog);
  if (!Number.isSafeInteger(days) || days<1 || id(start)!==start ||
      (history.length && nextDay(history.at(-1).puzzleId)!==start)) throw Error("Invalid calendar bounds");
  const ready = new Map(), recent = [];
  function record({puzzleId,word}) {
    ready.set(word, eligibleFrom(puzzleId));
    recent.push(word);
    if (recent.length>7) recent.shift();
  }
  history.forEach(record);
  const {themes,words}=catalog;
  const reserved = new Set(), seasonal = new Set();
  for (const [key,list] of Object.entries(themes))
    for (const w of list) (/^\d\d$/.test(key) ? seasonal : reserved).add(w);
  const ordinary = {};
  for (const n of [4,5,6]) ordinary[n]=words.filter(w=>w.length===n&&!reserved.has(w)&&!seasonal.has(w));
  const result=[];
  while (days>0) {
    const count=Math.min(days, +endOfMonth(start).slice(8) - +start.slice(8) + 1);
    const dates=Array.from({length:count},(_,i)=>id(Date.parse(start)+i*DAY));
    const prev=start.endsWith("-01-01") ? [0,0,0] : quotas(id(Date.parse(start)-DAY));
    const [four,six,target]=quotas(dates.at(-1)).map((n,i)=>n-prev[i]);
    const left={4:four,5:count-four-six,6:six};
    const planned=new Map(), taken=new Set();
    function choose(date,pool,theme) {
      const choices=pool.filter(w=>left[w.length]>0&&!taken.has(w)&&!(ready.get(w)>date));
      if (!choices.length) return false;
      const word=choices[random(choices.length)];
      planned.set(date,{puzzleId:date,word,theme});
      taken.add(word);
      left[word.length]--;
      return true;
    }
    for (const date of dates) {
      const options=events(date).flatMap(name=>themes[name]||[]);
      if (options.length && !choose(date,options,"ricorrenza")) throw Error("No eligible holiday word for "+date);
    }
    const pool=(themes[start.slice(5,7)]||[]).filter(w=>!reserved.has(w));
    for (const date of shuffle(dates.filter(d=>!planned.has(d)),random)) {
      if (planned.size>=target) break;
      choose(date,pool,"stagione");
    }
    if (planned.size<target) throw Error("Insufficient seasonal words for "+start);
    const lengths=shuffle([4,5,6].flatMap(n=>Array(left[n]).fill(n)),random);
    for (const date of dates) {
      if (!planned.has(date)) {
        const size=lengths.pop();
        const distinct=w=>recent.every(v=>v.length!==size||[...w].filter((c,i)=>v[i]!==c).length>1);
        const candidates=ordinary[size].filter(w=>!(ready.get(w)>date)&&!taken.has(w));
        if (!choose(date,candidates.filter(distinct),"ordinaria") &&
            !choose(date,candidates,"ordinaria")) throw Error("Insufficient eligible words of length "+size+" for "+date);
      }
      const row=planned.get(date);
      result.push(row);
      record(row);
    }
    start=nextDay(dates.at(-1));
    days-=count;
  }
  return result;
}
module.exports={generate,checkCatalog,eligibleFrom,nextDay,endOfMonth,events};
