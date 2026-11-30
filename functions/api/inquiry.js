const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const clean=v=>typeof v==='string'?v.trim():'';
const categories=new Set(['Trading cards','Limited edition art','Rare collectibles','Collection storage & inventory management','Multiple items / ongoing acquisition mandate','Other']);
const budgets=new Set(['$10,000 – under $25,000','$25,000 – under $50,000','$50,000 – under $100,000','$100,000+','Private collection / ongoing acquisition mandate','Storage or collection management only']);
export async function onRequestPost({request,env}){
 if(!(env.RESEND_API_KEY&&env.RESEND_FROM&&env.ENQUIRY_TO&&env.TURNSTILE_SITE_KEY&&env.TURNSTILE_SECRET_KEY))return respond({error:'Enquiries are temporarily unavailable.'},503);
 const origin=request.headers.get('Origin');if(origin&&origin!==new URL(request.url).origin)return respond({error:'Invalid request origin.'},403);
 if(!String(request.headers.get('Content-Type')||'').toLowerCase().includes('application/json'))return respond({error:'Unsupported request format.'},415);
 if(Number(request.headers.get('Content-Length')||0)>16000)return respond({error:'Message too long.'},413);
 let b;try{const raw=await request.text();if(raw.length>16000)return respond({error:'Message too long.'},413);b=JSON.parse(raw);}catch{return respond({error:'Invalid enquiry.'},400);}
 if(!b||typeof b!=='object'||Array.isArray(b))return respond({error:'Invalid enquiry.'},400);
 if(clean(b.company_website))return respond({ok:true});
 const name=clean(b.name),email=clean(b.email),category=clean(b.category),budget=clean(b.budget),details=clean(b.details),token=clean(b.turnstileToken);
 if(!name||name.length>120||/[\r\n]/.test(name)||email.length>254||!/^([^\s@]+)@([^\s@]+)\.([^\s@]+)$/.test(email)||!categories.has(category)||!budgets.has(budget)||!details||details.length>3000)return respond({error:'Please review the required fields.'},400);
 if(!token||token.length>2048)return respond({error:'Please complete security verification.'},400);
 try{const v=new FormData();v.append('secret',env.TURNSTILE_SECRET_KEY);v.append('response',token);const ip=request.headers.get('CF-Connecting-IP');if(ip)v.append('remoteip',ip);const res=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:v});if(!res.ok)return respond({error:'Verification is temporarily unavailable.'},503);const result=await res.json();if(!result.success||result.hostname!==new URL(request.url).hostname||result.action!=='inquiry')return respond({error:'Security verification failed.'},400);}catch{return respond({error:'Verification is temporarily unavailable.'},503);}
 try{const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.RESEND_FROM,to:[env.ENQUIRY_TO],reply_to:email,subject:'RARE / JAPAN — Private acquisition inquiry',text:['Name: '+name,'Email: '+email,'Category: '+category,'Budget: '+budget,'','Details:',details].join('\n')})});if(!res.ok){console.error('Resend status',res.status);return respond({error:'Your inquiry could not be delivered. Please try again later.'},502);}}catch{return respond({error:'Your inquiry could not be delivered. Please try again later.'},502);}
 return respond({ok:true});
}