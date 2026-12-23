const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const context={document:{querySelector:()=>null},location:{pathname:'/'},window:{structuredClone},crypto:require('node:crypto').webcrypto,assert,console}
vm.runInNewContext(fs.readFileSync('store.js','utf8')+'\n'+fs.readFileSync('odds.js','utf8')+'\n'+`
${fs.readFileSync('admin.js','utf8').split('\n').filter(line=>/^const (totalRate|validRate)=/.test(line)).join('\n')}
const e=fresh()
prepareInventory(e)
let seq=0
crypto={getRandomValues:a=>{a[0]=seq++;return a}}
for(let profile=-1;profile<=3;profile++){
 if(profile!==-1)selectOdds(e.c,profile)
 const prizes=e.c.prizes.filter(p=>p.enabled)
 for(const p of prizes){p.limited=true;p.initial=1;e.inventory[p.id]=1}
 for(let mask=0;mask<32;mask++){
  prizes.forEach((p,i)=>e.inventory[p.id]=(mask>>i)&1)
  const {total}=distribution(e)
  const expected=prizes.map(p=>e.inventory[p.id]*Math.round(100*p.rate))
  assert.equal(total,expected.reduce((a,b)=>a+b))
  if(!mask){assert.equal(choose(e),undefined);continue}
  const counts=prizes.map(()=>0)
  for(let i=0;i<total;i++){
   seq=i
   const id=choose(e).id
   counts[prizes.findIndex(p=>p.id===id)]++
  }
  assert.deepEqual(counts,expected)
 }
}
let tries=0
crypto={getRandomValues:a=>{a[0]=tries++?456:4294967295;return a}}
assert.equal(ticket(10000),456);assert.equal(tries,2)
e.c.max=1;e.total=1;assert.equal(choose(e),undefined)
console.log('PASS 5 distributions x 32 stock combinations, 800,000 integer tickets, tail rejection & cap')
`,context)
