(()=>{
const model={"id":"8806f180","title":"رياضيات • تجربة الكاميرا • اختبار تجريبي • الفصل الأول","hash":1995505118,"rows":[{"i":1,"j":1,"tf":false,"n":4,"a":1,"m":1},{"i":1,"j":2,"tf":false,"n":4,"a":3,"m":1},{"i":1,"j":3,"tf":false,"n":4,"a":0,"m":1},{"i":1,"j":4,"tf":false,"n":4,"a":2,"m":1},{"i":1,"j":5,"tf":false,"n":4,"a":1,"m":1},{"i":1,"j":6,"tf":false,"n":4,"a":3,"m":1},{"i":1,"j":7,"tf":false,"n":4,"a":0,"m":1},{"i":1,"j":8,"tf":false,"n":4,"a":2,"m":1},{"i":1,"j":9,"tf":false,"n":4,"a":1,"m":1},{"i":1,"j":10,"tf":false,"n":4,"a":3,"m":1}],"en":false,"total":10,"time":1798490906155,"results":[]};
const panel=document.createElement('dialog');
panel.dir='rtl';panel.style.cssText='width:min(94vw,580px);max-height:94dvh;box-sizing:border-box;overflow:auto;background:#fff;color:#142945;border:1px solid #ccd9e5;border-radius:18px;padding:18px;font:16px/1.7 Arial';
panel.innerHTML='<button id="exitDemo" class="btn sec" style="float:left">إغلاق</button><b>لجاني · تجربة الكاميرا</b><h2 style="margin:12px 0">رياضيات · ١٠ أسئلة</h2><p>النموذج <b dir="ltr">8806f180</b> · الدرجة المتوقعة ٨ من ١٠</p><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn sec" target="_blank" href="./camera-test/quiz.pdf">الأسئلة PDF</a><a class="btn sec" target="_blank" href="./camera-test/student.pdf">الورقة المظللة PDF</a></div><p>أضف النموذج إلى حساب المعلم ثم افتح «تصحيح النهائي ونتائجي» في التطبيق بالحساب نفسه. صوّر الورقة برمز الطالب CAM-01 واحفظ النتيجة.</p><button class="btn" id="addSample">إضافة النموذج التجريبي لحسابي</button> <button class="btn sec" id="checkSample">تحديث النتيجة</button><p role="status" id="sampleStatus"></p><a href="./camera-test/student.png" target="_blank"><img src="./camera-test/student.png" style="width:100%;border:1px solid #ddd" alt="ورقة الطالب المحلولة"></a>';
document.body.append(panel);panel.showModal();
const q=id=>panel.querySelector('#'+id),out=q('sampleStatus'),add=q('addSample'),check=q('checkSample');
q('exitDemo').onclick=()=>panel.close();
async function run(save){
 const service=window.__lsync,u=service?.uid();
 if(!u){panel.close();window.LJ.modal();return}
 add.disabled=check.disabled=true;out.textContent='جارٍ التحقق من حسابك…';
 try{
 const path='final_omr?owner_id=eq.'+encodeURIComponent(u)+'&model_id=eq.'+model.id+'&select=student,payload';
 const rows=await service.sb(path,{signal:AbortSignal.timeout(15000)});
 if(u!==service.uid())throw Error();
 const key=rows.find(r=>r.student==='');
 if(key){
 const data=JSON.parse(key.payload);
 if(data.hash!==model.hash||JSON.stringify(data.rows)!==JSON.stringify(model.rows)){out.textContent='الرمز مستخدم لنموذج مختلف. لم نغيّر بياناتك.';return}
 }else if(save&&!rows.length){
 await service.sb('final_omr',{method:'POST',prefer:'return=minimal',signal:AbortSignal.timeout(15000),body:[{owner_id:u,model_id:model.id,student:'',payload:JSON.stringify(model)}]});
 }else{out.textContent='لم يُعثر على النموذج في حسابك. اضغط إضافة النموذج.';return}
 if(u!==service.uid())throw Error();
 add.hidden=true;add.style.display='none';
 const r=rows.find(r=>r.student==='CAM-01');
 if(r){const s=JSON.parse(r.payload);out.textContent='وصلت النتيجة من التصحيح · CAM-01 · '+s.sum+' من '+s.max}
 else out.textContent='النموذج موجود في حسابك. بعد حفظ الدرجة في التطبيق اضغط تحديث النتيجة.';
 }catch{out.textContent='تعذّر تأكيد المزامنة. تحقق من الاتصال وتسجيل الدخول ثم اضغط تحديث النتيجة.'}
 finally{add.disabled=check.disabled=false}
}
add.onclick=()=>run(true);check.onclick=()=>run(false);
if(!window.__lsync?.uid()){add.textContent='تسجيل الدخول';out.textContent='بعد تسجيل الدخول افتح رابط التجربة مجددًا.'}
})();