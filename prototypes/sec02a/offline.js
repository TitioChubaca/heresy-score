'use strict';
// Model of a private application cache, not browser CacheStorage or a security boundary.
function createCache(clock=Date.now){
 const data=new Map();let scope=null;
 function connect(reader,version){if(scope&&(scope.reader!==reader||scope.version!==version))data.clear();scope={reader,version}}
 function accept(response){if(!scope||response.reader!==scope.reader||response.version!==scope.version||response.expires<=clock())return false;data.set([response.reader,response.version,response.book,response.unit,response.type].join(':'),structuredClone(response));return true}
 function read(book,unit,type){if(!scope)return null;const key=[scope.reader,scope.version,book,unit,type].join(':'),v=data.get(key);if(!v||v.expires<=clock()){data.delete(key);return null}return structuredClone(v)}
 function disconnect(){data.clear();scope=null}
 return {connect,accept,read,disconnect};
}
module.exports={createCache};
