// Android already contains its own offline resources. No service worker or install prompt.
const installationRow=()=>'';
function writeDiaryBackup(){
 let ok=false;
 try{
  const text=JSON.stringify(db);
  for(let start=0;start<text.length;){
   let end=Math.min(start+65536,text.length);
   if(end<text.length&&/[\uD800-\uDBFF]/.test(text[end-1]))end--;
   if(!HafeBackup.append(text.slice(start,end)))throw Error('write');
   start=end;
  }
  ok=HafeBackup.finish();
 }catch{HafeBackup.finish()}
 toast(ok?'备份已保存':'备份未写完，请检查可用空间后重试');
}
function diaryBack(){
 if($('.sheet')){closeSheet();return true}
 if(page==='home')return false;
 const back=$('header.bar button[aria-label="返回"]');
 if(back)back.click();else go('home');
 return true;
}
