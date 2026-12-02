import React,{useState,useEffect,useMemo}from'react';import{uploadCoverage}from'./uploadCoverage.js';import{sourceNames}from'./adSources.js';import{today}from'./model.js';import{Empty,usePaging}from'./ui.jsx';import{supabase}from'./db.js';
export default function UploadCalendar({data,shop}){
 const curMonth=today().slice(0,7);
 const[month,setMonth]=useState(curMonth),[status,setStatus]=useState('all'),[day,setDay]=useState(''),[calData,setCalData]=useState(null),[calLoading,setCalLoading]=useState(false);
 useEffect(()=>{setDay('');setStatus('all');},[shop?.id,month]);
 useEffect(()=>{if(!supabase||!shop||month===curMonth){setCalData(null);setCalLoading(false);return;}let alive=true;setCalLoading(true);setCalData(null);
  const[y,m]=month.split('-').map(Number),lastDay=new Date(y,m,0).getDate();
  const from=month+'-01',to=month+'-'+String(lastDay).padStart(2,'0');
  Promise.all([
   supabase.from('mp_order_days').select('*').eq('shop_id',shop.id).gte('date',from).lte('date',to),
   supabase.from('mp_ad_parts').select('*').eq('shop_id',shop.id).gte('date',from).lte('date',to)
  ]).then(([od,ap])=>{
   if(alive){setCalData({order_days:od.data||[],ad_parts:ap.data||[]});setCalLoading(false);}
  });
  return()=>{alive=false;};},[shop?.id,month]);
 const effectiveData=calLoading?{order_days:[],ad_parts:[]}:calData||data;
 const rows=uploadCoverage(effectiveData,shop,month),labels={complete:'Lengkap',partial:'Sebagian / perlu sinkronisasi',missing:'Belum diunggah',upcoming:'Belum jatuh tempo'};
 const filtered=rows.filter(r=>!day||r.date===day).filter(r=>status==='all'?r.due||r.received.length:status==='todo'?r.due&&r.status!=='complete':r.status===status);const paging=usePaging(filtered,(shop?.id||'')+month+status+day);
 if(!shop)return <section className="panel upload-calendar"><Empty text="Pilih toko untuk melihat kalender upload" hint="Status dan tanggal yang belum diunggah akan mengikuti toko yang dipilih di atas."/></section>;
 const due=rows.filter(r=>r.due),missing=due.filter(r=>r.status==='missing').length,partial=due.filter(r=>r.status==='partial').length,complete=due.filter(r=>r.status==='complete').length;
 return <section className="panel upload-calendar"><div className="panel-heading"><div><h2>Kalender upload · {shop.name}</h2><p>Pemeriksaan harian sampai kemarin. Pilih bulan untuk mengecek tanggal yang kosong.</p></div><label className="field"><span>Bulan laporan</span><input aria-label="Bulan kalender upload" type="month" value={month} onChange={e=>setMonth(e.target.value)}/></label></div>
 <div className="coverage-counts"><span><b>{complete}</b> lengkap</span><span><b>{partial}</b> sebagian / perlu sinkronisasi</span><span><b>{missing}</b> belum diunggah</span></div>
 <div className="upload-month-grid">{rows.map(r=><button key={r.date} className={'upload-day '+(r.due||r.received.length?r.status:'upcoming')} title={r.date+' · '+labels[r.status]} onClick={()=>{setDay(r.date===day?'':r.date);setStatus(r.due||r.received.length?r.status:'all');}} aria-pressed={day===r.date}><strong>{Number(r.date.slice(-2))}</strong><small>{r.due||r.received.length?labels[r.status]:r.date===today()?'Hari ini':'Belum jatuh tempo'}</small></button>)}</div>
 <div className="table-toolbar"><select aria-label="Status upload harian" value={status} onChange={e=>{setStatus(e.target.value);setDay('');}}><option value="all">Semua tanggal yang diperiksa</option><option value="todo">Perlu dilengkapi sampai kemarin</option><option value="missing">Belum diunggah</option><option value="partial">Sebagian / perlu sinkronisasi</option><option value="complete">Lengkap</option></select>{day&&<button className="text-button" onClick={()=>{setDay('');setStatus('all');}}>Semua tanggal · {day} ×</button>}</div>
 <div className="table-scroll"><table><thead><tr><th>Tanggal</th>{(shop.platform==='shopee'?Object.keys(sourceNames):['orders']).map(k=><th key={k}>{sourceNames[k]}</th>)}<th>Status</th></tr></thead><tbody>{paging.items.map(r=><tr key={r.date}><td data-label="Tanggal"><strong>{r.date}</strong></td>{r.required.map(k=><td key={k} data-label={sourceNames[k]}><span className={'badge '+(r.received.includes(k)?'green':'unpaid')}>{r.received.includes(k)?'Sudah masuk':'Belum diunggah'}</span></td>)}<td data-label="Status"><span className={'badge '+(r.status==='complete'?'green':'unpaid')}>{r.mismatch?'Total otomatis tidak cocok':r.received.length+'/'+r.required.length+' sumber'}</span></td></tr>)}</tbody></table></div>{!filtered.length&&<Empty text="Tidak ada tanggal sesuai filter"/>}{paging.pager}
 <p className="coverage-note">Tanggal kosong berarti belum ada bukti upload, bukan berarti tidak ada pesanan. Sesuaikan bulan dengan masa operasional toko. {shop.platform!=='shopee'&&'Untuk TikTok/Lazada, kelengkapan diperiksa dari file pesanan; biaya iklan tetap diinput manual.'}</p></section>;
}
