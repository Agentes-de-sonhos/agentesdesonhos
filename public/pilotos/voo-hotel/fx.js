"use strict";
// PTAX venda de fechamento (SGS 1, Banco Central). Taxa interna do piloto, não da RCA.
const FX_POLICY = Object.freeze({spreadBps:350, maxCalendarDays:7, storageKey:"rca-ptax-v1", feed:"https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados/ultimos/10?formato=json"});
const FX_VERIFIED_SEED = Object.freeze({date:"2026-12-03",rate:5.6065});
const FX_DATE_FORMAT = new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"});
function fxDay(now=new Date()){return FX_DATE_FORMAT.format(now);}
function fxFresh(item,now=new Date()){
 if(!item||typeof item.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(item.date)||typeof item.rate!=="number"||!(item.rate>0&&item.rate<100))return false;
 const time=Date.parse(item.date+"T00:00:00Z");
 if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==item.date)return false;
 const age=(Date.parse(fxDay(now)+"T00:00:00Z")-time)/86400000;
 return age>=0&&age<=FX_POLICY.maxCalendarDays;
}
function fxLatest(items,now=new Date()){
 if(!Array.isArray(items))return null;
 return items.filter(x=>fxFresh(x,now)).sort((a,b)=>b.date.localeCompare(a.date))[0]??null;
}
function fxReadFeed(items,now=new Date()){
 if(!Array.isArray(items))return null;
 return fxLatest(items.filter(v=>v&&typeof v.data==="string"&&/^\d{2}\/\d{2}\/\d{4}$/.test(v.data)).map(v=>({date:v.data.split("/").reverse().join("-"),rate:Number(v.valor)})),now);
}
function fxBrl(usd,item){
 if(!item)return null;
 // Converte o total (aéreo + taxas) e arredonda uma única vez, ao centavo.
 const cents=BigInt(Math.round(usd*100));
 const ptax=BigInt(Math.round(item.rate*10000));
 const scaled=cents*ptax*BigInt(10000+FX_POLICY.spreadBps);
 return Number((scaled+50000000n)/100000000n)/100;
}
function fxReadCache(){
 try{return JSON.parse(localStorage.getItem(FX_POLICY.storageKey));}catch{return null;}
}
function fxWriteCache(item){
 try{localStorage.setItem(FX_POLICY.storageKey,JSON.stringify(item));}catch{}
}
async function fxFetch(){
 const ac=new AbortController();const timeout=setTimeout(()=>ac.abort(),6500);
 try{
  const response=await fetch(FX_POLICY.feed,{signal:ac.signal,mode:"cors",referrerPolicy:"no-referrer",credentials:"omit"});
  if(!response.ok)return null;
  return fxReadFeed(await response.json());
 } catch {return null;} finally {clearTimeout(timeout);}
}
