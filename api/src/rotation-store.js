"use strict";
const { gzipSync, gunzipSync } = require("node:zlib");
const { generate, checkCatalog, nextDay, endOfMonth, eligibleFrom } = require("./rotation");
const partitionKey = "rotation-v1", rowKey = "active";
const epoch = "2022-01-03";

function configuration(catalog, through) {
  checkCatalog(catalog);
  const payload = gzipSync(JSON.stringify(catalog)).toString("base64");
  if (payload.length > 32000 || endOfMonth(through)!==through) throw Error("Invalid rotation configuration");
  return { partitionKey, rowKey, payload, through, enabled:true };
}

async function current(table) {
  try { return await table.getEntity(partitionKey,rowKey); }
  catch (error) {
    if (error.statusCode===404) return null;
    throw error;
  }
}

// Only explicit offline imports can enable the timer. Never reset a newer checkpoint.
async function checkActivation(table, config) {
  const prior = await current(table);
  if (!prior) return true;
  if (!config || prior.payload!==config.payload || prior.through<config.through || !prior.enabled)
    throw Error("Rotation already configured");
  return false;
}

async function enable(table, config) {
  if (await checkActivation(table,config)) await table.createEntity(config);
}

async function extend(table, today) {
  const state = await current(table);
  if (!state?.enabled) return "inactive";
  if (!state.etag || !/^\d{4}-\d{2}-\d{2}$/.test(state.through) || endOfMonth(state.through)!==state.through)
    throw Error("Invalid checkpoint");
  const target = endOfMonth(String(+today.slice(0,4)+1)+today.slice(4,7)+"-01");
  if (state.through>=target) return state.through;
  const catalog=JSON.parse(gunzipSync(Buffer.from(state.payload,"base64"),{maxOutputLength:500000}));
  checkCatalog(catalog);
  const start=nextDay(state.through);
  const first=[epoch,String(+start.slice(0,4)-6)+start.slice(4)].sort()[1];
  const last=endOfMonth(start);
  const filter="PartitionKey ge '"+first.slice(0,7)+"' and PartitionKey le '"+start.slice(0,7)+"'";
  const history=[];
  for await (const row of table.listEntities({ queryOptions:{ filter } })) {
    if (row.rowKey<first || row.rowKey>last) continue;
    if (row.partitionKey!==row.rowKey.slice(0,7) || !/^[a-z]{4,6}$/.test(row.word)) throw Error("Invalid calendar");
    history.push({puzzleId:row.rowKey,word:row.word});
  }
  history.sort((a,b)=>a.puzzleId.localeCompare(b.puzzleId));
  let expected=first;
  const lastUse=new Map();
  for (const row of history) {
    if (row.puzzleId>=start && (!catalog.words.includes(row.word) || lastUse.get(row.word)>row.puzzleId))
      throw Error("Invalid month after checkpoint");
    lastUse.set(row.word,eligibleFrom(row.puzzleId));
    if (row.puzzleId!==expected) throw Error("Gap in calendar");
    expected=nextDay(expected);
  }
  // Recover a full monthly transaction committed just before a crash.
  if (expected===start) {
    const rows=generate(catalog,history,start,+last.slice(8));
    await table.submitTransaction(rows.map(r=>["create",{
      partitionKey:start.slice(0,7),rowKey:r.puzzleId,word:r.word
    }]));
  } else if (expected!==nextDay(last)) throw Error("Partial or missing month");
  await table.updateEntity({partitionKey,rowKey,through:last},"Merge",{etag:state.etag});
  return last;
}
module.exports={configuration,checkActivation,enable,extend};
