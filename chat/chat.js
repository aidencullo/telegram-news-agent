const $=name=>document.getElementById(name);
const w=new Worker(new URL('./model.js',import.meta.url),{type:'module'});
let ready=false,busy=false,history=[],pending=null;
function status(text){$('status').textContent=text;}
function bubble(role,text){const item=document.createElement('div');item.className='bubble '+role;const label=document.createElement('strong');label.textContent=role==='user'?'You':'Local AI';const body=document.createElement('span');body.textContent=text;item.append(label,body);$('chat').append(item);return body;}
function controls(){$('send').disabled=!ready||busy;$('clear').disabled=busy;}
$('load').onclick=()=>{$('load').disabled=true;status('Downloading the model. This may take a minute…');w.postMessage({type:'load'});};
$('send').onclick=()=>{const input=$('prompt').value.trim();if(!input||!ready||busy)return;busy=true;controls();$('prompt').value='';bubble('user',input);pending=bubble('assistant','Thinking…');status('Generating a reply on this device…');history.push({role:'user',content:input});w.postMessage({type:'ask',messages:history.slice(-5)});};
$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('send').click();}};
$('clear').onclick=()=>{history=[];$('chat').replaceChildren();$('prompt').focus();};
w.onmessage=({data:m})=>{if(m.type==='progress'){status(m.text);}if(m.type==='ready'){ready=true;$('load').hidden=true;status('Ready. The model is running on this device.');controls();}if(m.type==='reply'){pending.textContent=m.text;history.push({role:'assistant',content:m.text});history=history.slice(-6);busy=false;status('Ready. The model is running on this device.');controls();}if(m.type==='error'){if(busy){pending.textContent='The model could not finish this reply.';history.pop();busy=false;}if(!ready)$('load').disabled=false;status(m.text);controls();}};
w.onerror=()=>{ready=false;busy=false;status('The model could not start. Try reloading in a current desktop browser.');controls();};
