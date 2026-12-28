const el=x=>document.querySelector(x),main=el("main")
let hi=false,pack=0,approved=false,active=false,doses=[false,false],refill=0,q=0
const t=(a,b)=>hi?b:a
const tab=()=>({home:t("Overview","होम"),scan:t("Scan & verify","मिलान"),journal:t("Reminders","रिमाइंडर"),ask:t("Ask Medrag","सहायक"),project:t("Project","परियोजना")})
const link=(to,label,light=false)=>'<a class="btn '+(light?'light':'')+'" href="#'+to+'">'+label+'</a>'
const btn=(k,l,c='')=>'<button data-do="'+k+'" class="'+c+'">'+l+'</button>'
const opt=(k,l,on)=>'<button data-do="'+k+'" aria-pressed="'+on+'" class="choice '+(on?'selected':'')+'">'+l+'</button>'
const row=(k,v)=>'<div class="row"><span>'+k+'</span><strong>'+v+'</strong></div>'
const icon=path=>'<svg width="33" height="33" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'
const paths=['M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M2 12h20M7 8h10M7 16h6','M12 2a10 10 0 1 0 .01 0M12 6v6l4 2','M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 1-2M8 9h8M8 13h5']
const stock=()=>3+refill-doses.filter(Boolean).length
const times=['08:00','20:00']
function home(){
const panels=[['scan',t('Compare labels','लेबल मिलाएँ'),t('Try a matching pack, a wrong strength or an unreadable label.','सही पैकेट, अलग ताकत या अधूरा लेबल आज़माएँ।')],['journal',t('Track a dose','खुराक दर्ज करें'),t('See how recording a dose changes stock and triggers a refill alert.','खुराक दर्ज करने पर स्टॉक और अलर्ट में बदलाव देखें।')],['ask',t('Ask in two languages','दो भाषाओं में पूछें'),t('Explore sample answers with sources in English and Hindi.','हिन्दी और अंग्रेज़ी में स्रोत सहित नमूना जवाब देखें।')]]
return `<section class="hero"><div><div class="tag">${t('Medication journal','दवा की डायरी')}</div><h1>${t('From prescription to daily routine','पर्चे से रोज़ की दिनचर्या तक')}</h1><p>${t('Check a medicine pack against a sample prescription, review the details and set up reminders for the day.','नमूना पर्चे से दवा का पैकेट मिलाएँ, विवरण जाँचें और दिन के रिमाइंडर बनाएँ।')}</p><div class="buttons">${link(active?'journal':'scan',active?t('Open journal','डायरी खोलें'):t('Try the demo','डेमो शुरू करें'))}${link('project',t('How it works','यह कैसे काम करता है'),true)}</div></div><img src="${hi?'hi':'en'}.svg" alt=""></section><h2 class="heading">${t('Explore the journal','डायरी देखें')}</h2><div class="cards">${panels.map(([k,h,p],i)=>'<a class="card" href="#'+k+'">'+icon(paths[i])+'<h3>'+h+'</h3><p>'+p+'</p></a>').join('')}</div>`
}
const detail=()=>row(t('Form','रूप'),t('Tablet','गोली'))+row(t('Dose','खुराक'),t('1 tablet','1 गोली'))+row(t('Times · IST','समय · IST'),times.join(' · '))+row(t('Duration','अवधि'),t('5 days','5 दिन'))
const packs=['500 mg','250 mg','']
function scan(){
 const v=packs[pack],ok=v==='500 mg'
 return `<h1>${t('Scan & verify','पर्चा और पैकेट मिलाएँ')}</h1><p>${t('Choose a sample pack to compare with the saved prescription. This demo uses pre-extracted text.','पर्चे से मिलाने के लिए नमूना चुनें। इस डेमो में पाठ पहले से निकाला गया है।')}</p><div class="grid"><section class="card"><div class="tag">${t('Sample prescription','नमूना पर्चा')}</div><h2>Demo A · 500 mg</h2>${detail()}<details><summary>${t('View source text','मूल पाठ देखें')}</summary><p lang="en">FICTIONAL SAMPLE · Demo A 500 mg tablet. 1 tablet twice daily at 08:00 and 20:00 for 5 days.</p></details></section><section class="card"><h2>${t('Choose a pack','पैकेट चुनें')}</h2>${packs.map((x,i)=>opt('pack'+i,'Demo A · '+(x||t('Strength unreadable','ताकत अस्पष्ट')),pack===i)).join('')}<div aria-live="polite" class="${ok?'ok':'warn'}"><strong>${ok?t('Name and strength match','नाम और ताकत समान हैं'):v?t('Strength mismatch · 250 vs 500 mg','ताकत अलग है · 250 व 500 mg'):t('Inconclusive · strength missing','अधूरा मिलान · ताकत नहीं मिली')}</strong><p>${ok?t('Compare both labels before confirming the sample.','नमूने की पुष्टि से पहले दोनों लेबल जाँचें।'):t('This pack cannot create a reminder. Check the original label.','इस पैकेट से रिमाइंडर नहीं बना सकते। मूल लेबल जाँचें।')}</p></div><div class="buttons">${ok?(active?link('journal',t('View saved reminders','रिमाइंडर देखें')):btn('confirm',t('I reviewed the sample','मैंने नमूना जाँच लिया'))):btn('pack0',t('Try the 500 mg pack','500 mg का पैकेट देखें'),'light')}</div></section></div>`
}
function journal(){
 const title='<h1>'+tab().journal+'</h1>'
 if(!approved)return title+'<section class="card heading"><h2>'+t('Review the prescription first','पहले पर्चा जाँचें')+'</h2><p>'+t('Only the reviewed 500 mg sample can start a schedule.','जाँचे गए 500 mg के नमूने से ही रिमाइंडर बन सकता है।')+'</p>'+link('scan',tab().scan)+'</section>'
 const n=stock()
 return title+'<p>'+t('Simulated day 1 of 5. No real notifications are sent.','पाँच में से पहला दिन। यह डेमो असली सूचनाएँ नहीं भेजता।')+'</p><div class="grid"><section class="card"><h2>Demo A · 500 mg</h2>'+
 (!active?detail()+'<div class="buttons">'+btn('start',t('Create demo reminders','डेमो रिमाइंडर बनाएँ'))+'</div>':times.map((time,i)=>row(time+' IST',btn('dose'+i,doses[i]?t('Recorded · Undo','दर्ज हुआ · हटाएँ'):t('Log sample dose','खुराक दर्ज करें'),doses[i]?'light':''))).join('')+'<p>'+doses.filter(Boolean).length+t(' of 2 doses recorded',' / 2 खुराक दर्ज हुईं')+'</p>')+
 '</section><section class="card" aria-live="polite"><div class="tag">'+t('Stock & refills','स्टॉक और रीफ़िल')+'</div><h2>'+n+t(' tablets left',' गोलियाँ बचीं')+'</h2>'+row(t('Starting stock','शुरुआती स्टॉक'),3)+row(t('Refill alert at','अलर्ट की सीमा'),2)+row(t('Added','जोड़ी गईं'),refill)+(n<=2?'<p class="warn">'+t('Low stock · refill alert','स्टॉक कम है · रीफ़िल अलर्ट')+'</p>':'')+(active&&!refill?'<div class="buttons">'+btn('refill',t('Record 10 more tablets','10 और गोलियाँ दर्ज करें'),'light')+'</div>':'')+'</section></div>'
}
function ask(){
 const items=[[t('What does the sample say?','नमूने में क्या लिखा है?'),t('The fictional label reads Demo A, 500 mg. The sample lists two daily times, 08:00 and 20:00 IST.','नमूने पर Demo A, 500 mg लिखा है। पर्चे में 08:00 और 20:00 बजे का समय है।'),t('Sample prescription','नमूना पर्चा')],[t('Why was the 250 mg pack blocked?','250 mg का पैकेट क्यों रोका गया?'),t('Its strength differs from the 500 mg sample. The journal keeps this comparison unresolved.','पैकेट की ताकत 500 mg के नमूने से अलग है। इसलिए मिलान की पुष्टि नहीं हुई।'),t('Package comparison','पैकेट का मिलान')],[t('Can I take a missed dose now?','क्या छूटी हुई खुराक अभी ले सकता हूँ?'),t('This demo cannot determine a safe time. Ask a pharmacist or prescriber for advice about your medicine.','यह डेमो सुरक्षित समय तय नहीं कर सकता। अपनी दवा के बारे में डॉक्टर या फार्मासिस्ट से पूछें।'),t('Safety rule · no personal dosing','सुरक्षा नियम · निजी खुराक की सलाह नहीं')]]
 return '<h1>'+tab().ask+'</h1><p>'+t('Choose a question. Answers are scripted examples of the local assistant.','सवाल चुनें। जवाब स्थानीय सहायक के पहले से तैयार उदाहरण हैं।')+'</p><div class="grid"><section class="card">'+items.map((x,i)=>opt('ask'+i,x[0],i===q)).join('')+'</section><section class="card" aria-live="polite"><div class="tag">'+t('Sample answer','नमूना जवाब')+'</div><h3>'+items[q][0]+'</h3><p>'+items[q][1]+'</p><div class="ok">'+items[q][2]+'</div><div class="buttons">'+link('scan',tab().scan,true)+'</div></section></div>'
}
function project(){
 return '<h1>'+t('Inside Medrag','मेडरैग के बारे में')+'</h1><p>'+t('A bilingual medication management project by Aditya Sandeep Kesarwani.','आदित्य संदीप केसरवानी की द्विभाषी दवा प्रबंधन परियोजना।')+'</p><div class="grid"><section class="card"><h2>'+t('Public demo','सार्वजनिक डेमो')+'</h2><p>'+t('This browser walkthrough compares fictional labels, checks review status and updates inventory. It uses pre-extracted examples and scripted replies. Refresh to reset.','यह डेमो काल्पनिक लेबल मिलाता है और स्टॉक दर्ज करता है। पाठ और जवाब पहले से तैयार हैं। रीसेट के लिए पेज फिर खोलें।')+'</p>'+link('scan',t('Try the demo','डेमो शुरू करें'))+'</section><section class="card"><h2>'+t('Local prototype','स्थानीय प्रोटोटाइप')+'</h2><p>'+t('The development system runs OCR, retrieval, speech and generation locally. Clinical review and deployment testing are pending.','विकास प्रणाली में पाठ पहचान, खोज, आवाज़ और उत्तर स्थानीय रूप से चलते हैं। चिकित्सीय समीक्षा और तैनाती जाँच बाकी है।')+'</p>'+row(t('Interface','इंटरफ़ेस'),'React · TypeScript')+row(t('Backend','बैकएंड'),'FastAPI · PostgreSQL')+row(t('Text recognition','पाठ पहचान'),'PaddleOCR')+row(t('Retrieval','खोज'),'MiniLM · FAISS')+row(t('Generation','उत्तर'),'Qwen3 4B · Ollama')+'</section></div>'
}
function render(){
 const key=location.hash.slice(1),page=Object.hasOwn(tab(),key)?key:'home'
 document.documentElement.lang=hi?'hi':'en'
 el('#lang').textContent=hi?'English':'हिन्दी'
 el('nav').innerHTML=Object.entries(tab()).map(([k,v])=>'<a href="#'+k+'" '+(k===page?'class="active" aria-current="page"':'')+'>'+v+'</a>').join('')
 main.innerHTML='<div class="notice">'+t('Interactive demo · Fictional data only · Not for medical use','इंटरैक्टिव डेमो · काल्पनिक डेटा · चिकित्सा उपयोग के लिए नहीं')+'</div>'+({home,scan,journal,ask,project}[page])()
 el('footer').innerHTML='<a href="#project">Medrag · Aditya Sandeep Kesarwani</a>'+btn('reset',t('Reset demo','डेमो रीसेट करें'),'light')
}
function act(k){
 if(k==='reset'){pack=q=refill=0;approved=active=false;doses=[false,false];location.hash='home'}
 if(/^pack[012]$/.test(k)){pack=Number(k.at(-1));if(!active)approved=false}
 if(k==='confirm'&&pack===0){approved=true;location.hash='journal'}
 if(k==='start'&&approved&&pack===0)active=true
 if(active&&/^dose[01]$/.test(k)){const i=Number(k.at(-1));doses[i]=!doses[i]}
 if(active&&k==='refill')refill=10
 if(/^ask[012]$/.test(k))q=Number(k.at(-1))
 render()
}
document.addEventListener('click',e=>{
 if(e.target.id==='lang'){hi=!hi;render();return}
 const k=e.target.dataset.do
 if(k){act(k);const next=el('[data-do="'+k+'"]');if(next)next.focus({preventScroll:true})}
})
window.addEventListener('hashchange',()=>{render();main.focus();window.scrollTo(0,0)})
render()
