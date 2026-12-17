'use strict';
const {createLab}=require('./origin');
const lab=createLab(process.argv[2]),a=lab.register(),b=lab.register();
lab.grant(a,'synthetic-a',{done:[1,3],paused:2,images:[1]});
lab.grant(b,'synthetic-b',{prepared:1,historical:true});
lab.server.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({port:lab.server.address().port,a,b})));
// Test-only control channel on stdin, not exposed over HTTP.
require('node:readline').createInterface({input:process.stdin}).on('line',line=>{try{const v=JSON.parse(line);if(v.rotate)lab.rotate();if(v.revoke)lab.revoke(v.revoke==='a'?a:b);if(v.configure)lab.configure(v.configure);if(v.grant)lab.grant(v.reader==='a'?a:b,v.book,v.grant);console.log('ACK')}catch{console.log('ERROR')}});
