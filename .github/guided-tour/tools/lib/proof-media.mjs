// Keep the native viewer, retry state and source-stop checks. A photo count
// is not a URL. Only enlarge media the order already has.
export function patchProof(source) {
  const start=source.indexOf('function c2({media:');
  const end=source.indexOf('function uY(',start);
  let proof=source.slice(start,end);
  if (start<0 || end<0 || !proof.includes('function dY({proof:')) throw Error('Order proof renderer drift');
  if (proof.includes('os-proof-photos')) return source;
  const patch=(a,b)=>{
    if (proof.split(a).length!==2) throw Error('Order proof drift '+a);
    proof=proof.replace(a,()=>b);
  };
  patch('size:"lg",title:o.label','size:"lg",initialFocus:"dismiss",title:o.label');
  patch('cM,{className:"signature"', 'cM,{"data-testid":"os-proof-signature",className:"signature"');
  patch('cM,{children:v.map','cM,{"data-testid":"os-proof-photos",children:v.map');
  for (const [en,tw] of [
    ['Signed','簽收時間'],['Type','簽收方式'],['Signed by','簽收人'],['Proof','簽收證明'],
    ['Signature','簽名'],['Enlarge the signature','放大簽名'],['Video','影片'],['Play','播放'],
    ['Delivery video','簽收影片'],['Photos (','配送照片（'],['Recorded photos','已記錄照片'],
    [' recorded · ',' 張，'],[' available to view',' 張可檢視'],['Note','備註'],
    ['Proof taken at another stop','證明來自其他站點'],['Signed, no proof on file','已簽收，沒有簽收證明'],
    ['No media on file','未附影像'],['Close','關閉'],['Retry','重試'],[' could not load.','載入失敗。'],
  ]) {
    const key=JSON.stringify(en);
    if (!proof.includes(key)) throw Error('Order proof label drift '+en);
    proof=proof.replaceAll(key,'orderText('+key+','+JSON.stringify(tw)+')');
  }
  patch('v.length,")"', 'v.length,orderText(")","）")');
  for (const [a,b] of [
    ['`Delivery photo ${k+1}`','`配送照片 ${k+1}`'],['`Enlarge photo ${k+1}`','`放大照片 ${k+1}`'],
    ['`Proof taken at stop ${p+1}`','`證明來自第 ${p+1} 站`'],['`Retry ${e.label}`','`重新載入${e.label}`']
  ]) patch(a,'orderText('+a+','+b+')');
  for(const [en,tw] of [
    ['Proof is recorded when the order is delivered.','送達後才會記錄簽收證明。'],
    ['Awaiting proof of delivery.','等待簽收證明。'],['Signed, no proof on file.','已簽收，沒有簽收證明。'],
    ['No proof of delivery','沒有簽收證明'],
  ]) patch(JSON.stringify(en),'orderText('+JSON.stringify(en)+','+JSON.stringify(tw)+')');
  return (source.slice(0,start)+proof+source.slice(end))
    .replace('children:"Proof of delivery"','children:orderText("Proof of delivery","簽收證明")');
}
