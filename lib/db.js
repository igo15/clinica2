import {neon} from '@neondatabase/serverless';
let _sql;
export const sql=(...a)=>(_sql||(_sql=neon(process.env.DATABASE_URL)))(...a);
let ready;
export function init(){
 return ready||(ready=(async()=>{
  await sql`create table if not exists services(id serial primary key,name text not null,descr text default '')`;
  await sql`create table if not exists team(id serial primary key,name text not null,spec text default '')`;
  await sql`create table if not exists appts(id serial primary key,name text not null,phone text not null,service text,team_id int,date text,hour text,status text default 'Pendente',consent_at timestamptz,created timestamptz default now())`;
  await sql`create unique index if not exists uq on appts(team_id,date,hour) where status<>'Cancelado'`;
  await sql`create table if not exists attempts(ip text,ts timestamptz default now())`;
  const [{c}]=await sql`select count(*)::int c from services`;
  if(!c){
   await sql`insert into services(name,descr) values('Clínica geral','Avaliação, limpeza e prevenção.'),('Ortodontia','Aparelhos fixos e alinhadores.'),('Implantes','Reabilitação com segurança.'),('Clareamento','Sorriso mais claro.')`;
   await sql`insert into team(name,spec) values('Dra. Ana Lima','Implantodontia'),('Dr. Paulo Reis','Ortodontia')`;
  }
 })().catch(e=>{ready=null;throw e}));
}
