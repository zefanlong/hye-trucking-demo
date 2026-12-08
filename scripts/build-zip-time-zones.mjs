// Run from the repository root: node scripts/build-zip-time-zones.mjs
// Uses existing local ZIP assets and the installed geo-tz dependency; no network calls.
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require=createRequire(process.cwd()+'/package.json');const {find}=require('geo-tz/now');
const rows=(await readFile('oms/map-data/zip-points.csv','utf8')).trim().split('\n');
const resolved = new Map();
for (const row of rows) { const [zip,lon,lat]=row.split(','); const zone=find(Number(lat),Number(lon))[0]; if(zone) resolved.set(zip,zone); }
const localities=(await readFile('oms/map-data/zip-localities.tsv','utf8')).split('\n').filter(row=>row&&!row.startsWith('#')).map(row=>row.split('\t'));
const cityZones=new Map();
for(const [zip,city,state] of localities) { const zone=resolved.get(zip); if(!zone)continue;const key=city.toLowerCase()+'|'+state;if(!cityZones.has(key))cityZones.set(key,new Set());cityZones.get(key).add(zone); }
for(const [zip,city,state] of localities) { if(resolved.has(zip))continue;const choices=cityZones.get(city.toLowerCase()+'|'+state);if(choices?.size===1)resolved.set(zip,[...choices][0]); }
const zones=[],ranges=[];
for(const [zip,zone] of [...resolved].sort(([a],[b])=>a.localeCompare(b))) { let i=zones.indexOf(zone);if(i<0){i=zones.length;zones.push(zone)}const n=Number(zip),last=ranges.at(-1);if(last&&last[1]+1===n&&last[2]===i)last[1]=n;else ranges.push([n,n,i]); }
let previous = -1;
const packed = ranges.map(([start,end,zone])=>{const encoded=[start-previous,end-start,zone].map(n=>n.toString(36)).join('.');previous=end;return encoded}).join(',');
await writeFile('oms/map-data/zip-time-zones.js',`// Derived 2026-11-25 from local ZIP representative points using geo-tz/now; additional locality ZIPs use an unambiguous city/state zone.
// Sources: local Census ZCTA ZIP points and GeoNames US ZIP localities (CC BY 4.0, https://www.geonames.org/export/zip/).
const zones = ${JSON.stringify(zones)};
// Base-36 triples: gap from previous end, range length, zone index.
let previous = -1;
const ranges = '${packed}'.split(',').map(entry => {
  const [gap, length, zone] = entry.split('.').map(part => parseInt(part, 36));
  const start = previous + gap; previous = start + length; return [start, previous, zone];
});
export function zipTimeZone(value) {
  const zip = String(value ?? '');
  if (!/^\\d{5}$/.test(zip)) return undefined;
  const target = Number(zip);
  let low = 0, high = ranges.length - 1;
  while (low <= high) { const mid = (low + high) >> 1, [start, end, zone] = ranges[mid];
    if (target < start) high = mid - 1; else if (target > end) low = mid + 1; else return zones[zone];
  }
  return undefined;
}
`);
console.log(JSON.stringify({points:rows.length,zones:zones.length,ranges:ranges.length}));
