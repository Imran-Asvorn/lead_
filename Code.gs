// Chele USA upgrade endpoint. Deploy as a web app executing as the owner.
// Set the recipient once in the editor with configure(), then authorize MailApp.
function configure() {
  PropertiesService.getScriptProperties().setProperty('recipient', 'aleezaashraf@asvorn.com');
  console.log(MailApp.getRemainingDailyQuota());
}
function doPost(e) {
  function result(status) {
    return ContentService.createTextOutput(JSON.stringify({status:status})).setMimeType(ContentService.MimeType.JSON);
  }
  if (!e || !e.parameter || e.contentLength > 2048) return result('invalid');
  const p=e.parameter, name=String(p.name||'').trim(), email=String(p.email||'').trim().toLowerCase();
  if (p.website || !name || name.length>80 || /[\x00-\x1f\x7f]/.test(name)
      || email.length>160 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)
      || !['Import CSV','Export CSV'].includes(p.feature)) return result('invalid');
  const lock=LockService.getScriptLock();
  if (!lock.tryLock(3000)) return result('busy');
  try {
    const store=PropertiesService.getScriptProperties(), to=store.getProperty('recipient');
    if(!to) return result('unavailable');
    const cache=CacheService.getScriptCache();
    const key=Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,email+p.feature));
    if(cache.get(key)) return result('duplicate');
    const hour='limit'+Math.floor(Date.now()/3600000), count=Number(cache.get(hour)||0);
    if(count>=10 || MailApp.getRemainingDailyQuota()<1) return result('busy');
    const id=Utilities.getUuid();
    MailApp.sendEmail({to:to,replyTo:email,subject:'Chele USA | $10 CSV upgrade request',
      body:['New request (no payment taken)',p.feature,'Name: '+name,'Email: '+email,'Reference: '+id].join('\n')});
    cache.put(key,id,300);
    cache.put(hour,String(count+1),3600);
    return result('sent');
  } catch(error) { return result('unavailable'); }
  finally { lock.releaseLock(); }
}
