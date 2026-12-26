const test = require("node:test");
const assert = require("node:assert/strict");
const { eligibleFrom, events, generate, checkCatalog } = require("../dist/rotation");
const { configuration, enable, extend } = require("../dist/rotation-store");
const { validate } = require("../scripts/calendar.cjs");
const { idAt, index } = require("../../calendar");

test("anniversaries use civil years, including February 29 and movable Italian holidays", () => {
  assert.equal(eligibleFrom("2024-02-29"), "2030-03-01");
  assert.equal(eligibleFrom("2027-01-01"), "2033-01-01");
  assert.ok(events("2027-03-28").includes("pasqua"));
  assert.ok(events("2027-03-29").includes("pasquetta"));
  assert.ok(events("2027-05-09").includes("mamma"));
  assert.ok(events("2027-02-09").includes("carnevale"));
  const rows = Array.from({length:index("2028-01-03")+1}, (_,i)=>({puzzleId:idAt(i),word:i?"casa":"mare"}));
  rows.at(-1).word="mare";
  assert.doesNotThrow(()=>validate(rows,"2028-01-03"));
  rows.at(-2).word="mare";
  assert.throws(()=>validate(rows.slice(0,-1),"2028-01-02"));
});

// Artificial vocabulary unrelated to the private calendar.
function fixture() {
  const words = [4,5,6].flatMap(n => Array.from({length:50},(_,i)=>
    "x".repeat(n-2)+String.fromCharCode(97+Math.floor(i/26),97+i%26)));
  const themes = {"01":words.filter((_,i)=>i%50<15), "01-01":[words[0]]};
  return {words,themes};
}

test("quotas and holiday priority hold, including a fixed seed and a depleted catalog", () => {
  const catalog=fixture();
  const generated=generate(catalog,[], "2027-01-01",31,()=>0);
  assert.equal(generated[0].theme,"ricorrenza");
  assert.equal(generated.filter(r=>r.theme!=="ordinaria").length,9);
  assert.deepEqual([4,5,6].map(n=>generated.filter(r=>r.word.length===n).length),[8,17,6]);
  assert.equal(new Set(generated.map(r=>r.word)).size,31);
  assert.throws(()=>generate(catalog,[{puzzleId:"2026-12-31",word:catalog.words[0]}],"2027-01-01",31));
  assert.throws(()=>checkCatalog(catalog,new Set()));
});

function memory() {
  const rows = Array.from({length:index("2026-12-31")+1},(_,i)=>({
    partitionKey:idAt(i).slice(0,7),rowKey:idAt(i),word:"casa"
  }));
  let config;
  return {
    rows,
    async getEntity(){ if(!config) throw { statusCode:404 }; return config; },
    async createEntity(row){ assert(!config); config={...row,etag:"1"}; },
    async updateEntity(row,mode,options){
      assert.equal(options.etag,config.etag);assert.equal(mode,"Merge");
      config={...config,...row,etag:"2"};
    },
    listEntities(){ return rows; },
    async submitTransaction(batch){
      for(const [operation,row] of batch){
        assert.equal(operation,"create");
        assert.equal(row.partitionKey,"2027-01");
        assert(!rows.some(other=>other.rowKey===row.rowKey));
        rows.push(row);
      }
    }
  };
}

test("rotation requires activation, reconciles an interrupted checkpoint and never replaces an existing date",async()=>{
  const table=memory(), today="2026-01-02";
  assert.equal(await extend(table,today),"inactive");
  const config=configuration(fixture(),"2026-12-31");
  await enable(table,config);
  await enable(table,config);
  const update=table.updateEntity;
  table.updateEntity=async()=>{throw Error("interrupted")};
  await assert.rejects(extend(table,today),/interrupted/);
  const before=structuredClone(table.rows);
  table.updateEntity=update;
  assert.equal(await extend(table,today),"2027-01-31");
  assert.equal(await extend(table,today),"2027-01-31");
  assert.deepEqual(table.rows,before);
  await enable(table,config);
  assert.equal((await table.getEntity()).through,"2027-01-31");
});

test("incomplete history and partial months stop the timer",async()=>{
  for (const broken of ["past","future"]) {
    const table=memory();
    await enable(table,configuration(fixture(),"2026-12-31"));
    if(broken==="past")table.rows.splice(50,1);
    else table.rows.push({partitionKey:"2027-01",rowKey:"2027-01-01",word:fixture().words[0]});
    await assert.rejects(extend(table,"2026-01-01"),/Gap|Partial/);
    assert.equal((await table.getEntity()).through,"2026-12-31");
  }
});
