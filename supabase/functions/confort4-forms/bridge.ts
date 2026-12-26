// Public gateway credential. The private link token stays in Supabase Vault.
const gateway='https://iloetojomzqtadkithtv.supabase.co/functions/v1/confort4-link';
const anon='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlsb2V0b2pvbXpxdGFka2l0aHR2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMxMzM2NzcsImV4cCI6MjA5ODcwOTY3N30.d8ieBl3tMWXN0UwPsQ8J4WK9NYqiCRyJEUVH_SfFTRY';
export async function bridge(rpc:(name:string,args?:unknown)=>Promise<any>,body:Record<string,unknown>,timeout=12000){
 const token=await rpc('confort4_bridge_token');
 if(!token)throw Error('link_unavailable');
 return fetch(gateway,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+anon,'x-confort4-link':token},body:JSON.stringify(body),signal:AbortSignal.timeout(timeout)});
}
