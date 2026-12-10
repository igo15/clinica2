import crypto from 'crypto';
import {sql,init} from '../../../lib/db';
export const dynamic='force-dynamic';
const SECRET=process.env.SESSION_SECRET||'',PASS=process.env.ADMIN_PASSWORD||'';
const J=(o,s=200,h={})=>Response.json(o,{status:s,headers:h});
const sign=v=>crypto.createHmac('sha256',SECRET).update(v).digest('hex');
const dig=s=>crypto.createHash('sha256').update(String(s)).digest();
const hrs=d=>{const w=new Date(d+'T12:00:00').getDay();return w===0?[]:w===6?[8,9,10]:[8,9,10,11,14,15,16,17]};
const okDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(new Date(d+'T12:00:00'));
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
function isAdmin(req){
 const m=(req.headers.get('cookie')||'').match(/(?:^|; )adm=([^;]+)/);if(!m||!SECRET)return false;
 const[e,h]=m[1].split('.');if(!h||+e<Date.now())return false;
 const a=Buffer.from(h),b=Buffer.from(sign(e));return a.length===b.length&&crypto.timingSafeEqual(a,b);
}
async function handle(req,{params}){
 const p=(await params).path,m=req.method,r='/'+p.join('/'),q=new URL(req.url).searchParams;
 if(!SECRET||!PASS||!process.env.DATABASE_URL)return J({error:'Servidor não configurado'},500);
 let b={};
 if(m==='POST'||m==='PATCH'){
  if(!(req.headers.get('content-type')||'').includes('application/json'))return J({error:'Formato inválido'},415);
  try{b=await req.json()}catch{return J({error:'JSON inválido'},400)}
 }
 try{
  await init();
  if(m==='GET'&&r==='/public')return J({services:await sql`select * from services order by id`,team:await sql`select * from team order by id`});
  if(m==='GET'&&r==='/busy'){
   if(!okDate(q.get('date')||''))return J({busy:[]});
   const x=await sql`select hour from appts where team_id=${+q.get('team')} and date=${q.get('date')} and status<>'Cancelado'`;
   return J({busy:x.map(i=>i.hour)});
  }
  if(m==='POST'&&r==='/appointments'){
   const name=String(b.name||'').trim().slice(0,100),phone=String(b.phone||'').replace(/[^\d+() -]/g,'').slice(0,20),h=String(b.hour||''),d=String(b.date||'');
   if(!name||phone.length<8||!b.consent||!okDate(d)||!/^\d{2}:00$/.test(h)||!hrs(d).includes(+h.slice(0,2))||d<today())return J({error:'Dados inválidos'},400);
   const [s]=await sql`select name from services where name=${String(b.service)}`,[t]=await sql`select id from team where id=${+b.team||0}`;
   if(!s||!t)return J({error:'Serviço ou profissional inválido'},400);
   try{await sql`insert into appts(name,phone,service,team_id,date,hour,consent_at) values(${name},${phone},${s.name},${t.id},${d},${h},now())`}
   catch(e){if(e.code==='23505')return J({error:'Horário indisponível'},409);throw e}
   return J({ok:true});
  }
  if(m==='POST'&&r==='/admin/login'){
   const ip=(req.headers.get('x-forwarded-for')||'x').split(',')[0].trim();
   const [{c}]=await sql`select count(*)::int c from attempts where ip=${ip} and ts>now()-interval '15 minutes'`;
   if(c>=10)return J({error:'Muitas tentativas. Aguarde 15 minutos.'},429);
   if(!crypto.timingSafeEqual(dig(b.password),dig(PASS))){await sql`insert into attempts(ip) values(${ip})`;return J({error:'Senha incorreta'},401)}
   const e=String(Date.now()+12*36e5);
   return J({ok:true},200,{'Set-Cookie':`adm=${e}.${sign(e)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200${process.env.NODE_ENV==='production'?'; Secure':''}`});
  }
  if(m==='POST'&&r==='/admin/logout')return J({ok:true},200,{'Set-Cookie':'adm=; Max-Age=0; Path=/'});
  if(r.startsWith('/admin')){
   if(!isAdmin(req))return J({error:'Não autorizado'},401);
   if(m==='GET'&&r==='/admin/appts')return J(await sql`select a.*,t.name prof from appts a left join team t on t.id=a.team_id order by date,hour`);
   const id=+p[2]||0;
   if(m==='PATCH'&&p[1]==='appts'){
    if(!['Pendente','Confirmado','Cancelado'].includes(b.status))return J({error:'Status inválido'},400);
    try{await sql`update appts set status=${b.status} where id=${id}`}catch(e){if(e.code==='23505')return J({error:'Horário já ocupado'},409);throw e}
    return J({ok:true});
   }
   const n=String(b.name||'').trim().slice(0,100),x=String(b.extra||'').slice(0,200);
   if(m==='POST'&&p[1]==='services'){if(!n)return J({error:'Nome obrigatório'},400);await sql`insert into services(name,descr) values(${n},${x})`;return J({ok:true})}
   if(m==='POST'&&p[1]==='team'){if(!n)return J({error:'Nome obrigatório'},400);await sql`insert into team(name,spec) values(${n},${x})`;return J({ok:true})}
   if(m==='DELETE'&&p[1]==='services'){await sql`delete from services where id=${id}`;return J({ok:true})}
   if(m==='DELETE'&&p[1]==='team'){await sql`delete from team where id=${id}`;return J({ok:true})}
  }
  return J({error:'Não encontrado'},404);
 }catch(e){console.error(e);return J({error:'Erro interno'},500)}
}
export const GET=handle,POST=handle,PATCH=handle,DELETE=handle;
