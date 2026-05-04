import { useState, useEffect, useRef } from 'react';
import {
  X, ChevronRight, Phone, Mail, MapPin,
  Lock, AlertTriangle, RotateCcw, ShieldAlert,
  Calendar as CalendarIcon, ChevronsDownUp, ChevronsUpDown,
} from 'lucide-react';
import type { ParentalTask, StepRecord, StepAttempt, Client, Lead } from '../data/mockData';
import { ClientCardDetail } from './ClientCardDetail';
import { LeadCardDetail } from './LeadCardDetail';
import { FUNNEL_STEPS, FUNNEL_STEP_ORDER, type FunnelOutcome } from '../data/funnelSteps';
import {
  clients as allClients, leads as allLeads,
  PRIORITY_MAP, LEAD_STATUSES_MAP, CLIENT_STATUSES_MAP, SEGMENTS_MAP,
} from '../data/mockData';
import { useRole } from '../contexts/RoleContext';
import { MGR_ORG } from '../data/orgData';

// ── Colours ──────────────────────────────────────────────────────────────────
const C = {
  bg:'#f4f6fb', white:'#fff', border:'#e4e8f0',
  primary:'#1a2744', second:'#6b7a99', muted:'#9aa3ba',
  blue:'#1E4D8C', blueL:'#dbeafe',
  red:'#ef4444', redL:'#fee2e2',
  orange:'#f97316', orangeL:'#ffedd5',
  green:'#16a34a', greenL:'#dcfce7',
  gray:'#f1f5f9',
};

const PHASE_STYLE: Record<string,{label:string;bg:string;color:string}> = {
  lead:      {label:'Лид',         bg:'#ede9fe', color:'#6d28d9'},
  sales:     {label:'Продажи',     bg:'#fef3c7', color:'#92400e'},
  service:   {label:'Сервис',      bg:'#ccfbf1', color:'#134e4a'},
  aftercare: {label:'Постпродажа', bg:'#dbeafe', color:'#1e40af'},
};

const MONTHS_RU = ['Январь','Февраль','Март','Апрель','Май','Июнь',
                   'Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const DAYS_RU = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const MGR_BG: Record<string,string> = {
  'Иванов А.':'#1E4D8C','Петрова М.':'#16A34A',
  'Сидоров К.':'#7c3aed','Жуков Д.':'#f97316','Ким А.':'#0891B2',
};

// ── Per-step max days (SLA fraud guard) ──────────────────────────────────────
const MAX_DAYS: Record<string, Record<'green'|'orange'|'red', number|null>> = {
  S21:  {green:5,  orange:2,  red:null},
  S22:  {green:3,  orange:3,  red:null},
  S31:  {green:7,  orange:2,  red:null},
  S32:  {green:7,  orange:5,  red:null},
  S33:  {green:5,  orange:3,  red:null},
  S33A: {green:3,  orange:5,  red:null},
  S34:  {green:2,  orange:3,  red:null},
  S41:  {green:2,  orange:2,  red:null},
  S42:  {green:1,  orange:3,  red:null},
  S43:  {green:2,  orange:3,  red:null},
  S44:  {green:null,orange:3, red:null},
  S51:  {green:30, orange:3,  red:null},
  S51P: {green:5,  orange:5,  red:null},
  S52:  {green:30, orange:7,  red:null},
  S53:  {green:14, orange:7,  red:null},
  S24:  {green:180,orange:90, red:null},
};
const TODAY_SIM = new Date(2026, 1, 20);

function getMaxDate(code:string, color:'green'|'orange'|'red'): Date|null {
  const days = MAX_DAYS[code]?.[color] ?? null;
  if (days === null) return null;
  const d = new Date(TODAY_SIM);
  d.setDate(d.getDate() + days);
  return d;
}
function isTerminalCode(code:string) { return code.startsWith('END_') || code === 'ESC'; }

// ── Date helpers ─────────────────────────────────────────────────────────────
const sod = (d:Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
function ddmmyyyy(d:Date) {
  return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;
}
function toISO(d:Date) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function fromISO(s:string):Date { const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d); }
function isoToDisplay(iso:string):string {
  const [y,m,d] = iso.split('-').map(Number);
  return `${String(d).padStart(2,'0')}.${String(m).padStart(2,'0')}.${y}`;
}

// ── Shared UI ────────────────────────────────────────────────────────────────
function Block({children,style,onClick,onMouseEnter,onMouseLeave}:{
  children:React.ReactNode;
  style?:React.CSSProperties;
  onClick?:()=>void;
  onMouseEnter?:(e:React.MouseEvent<HTMLDivElement>)=>void;
  onMouseLeave?:(e:React.MouseEvent<HTMLDivElement>)=>void;
}) {
  return (
    <div
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{background:C.white,borderRadius:12,border:`1px solid ${C.border}`,padding:'14px 16px',boxShadow:'0 1px 3px rgba(0,0,0,.06)',...style}}
    >
      {children}
    </div>
  );
}
function SecLabel({children,action}:{children:React.ReactNode;action?:React.ReactNode}) {
  return (
    <div style={{display:'flex',alignItems:'center',gap:6,fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.6px',color:C.muted,marginBottom:10}}>
      {children}<span style={{flex:1,height:1,background:C.border}}/>
      {action&&<span>{action}</span>}
    </div>
  );
}
function Badge({color,bg,dot,children}:{color:string;bg:string;dot?:boolean;children:React.ReactNode}) {
  return (
    <span style={{display:'inline-flex',alignItems:'center',gap:4,padding:'2px 9px',borderRadius:20,fontSize:11,fontWeight:600,color,background:bg,whiteSpace:'nowrap'}}>
      {dot&&<span style={{width:5,height:5,borderRadius:'50%',background:color,flexShrink:0}}/>}
      {children}
    </span>
  );
}
function ContactRow({icon,text,href}:{icon:React.ReactNode;text:string;href?:string}) {
  const content=(
    <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:5}}>
      <span style={{color:C.muted,flexShrink:0}}>{icon}</span>
      <span style={{fontSize:12,color:C.blue,fontWeight:500}}>{text}</span>
    </div>
  );
  return href?<a href={href} style={{textDecoration:'none'}}>{content}</a>:content;
}
function Field({label,value}:{label:string;value:React.ReactNode}) {
  return (
    <div style={{marginBottom:7}}>
      <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.4px',color:C.muted,marginBottom:2}}>{label}</div>
      <div style={{fontSize:12,color:C.primary}}>{value??'—'}</div>
    </div>
  );
}

// ── Calendar Picker ───────────────────────────────────────────────────────────
function CalendarPicker({value,onChange,maxDate,label,stepCode,outcomeColor}:{
  value:string; onChange:(v:string)=>void;
  maxDate:Date|null; label:string;
  stepCode:string; outcomeColor:'green'|'orange'|'red';
}) {
  const [open,setOpen] = useState(false);
  const [vy,setVy]     = useState(TODAY_SIM.getFullYear());
  const [vm,setVm]     = useState(TODAY_SIM.getMonth());
  const ref = useRef<HTMLDivElement>(null);

  useEffect(()=>{
    if(!open) return;
    const h=(e:MouseEvent)=>{ if(!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown',h);
    return()=>document.removeEventListener('mousedown',h);
  },[open]);

  const daysInMonth = new Date(vy,vm+1,0).getDate();
  const startOffset = (new Date(vy,vm,1).getDay()+6)%7;
  const cells:(number|null)[] = [...Array(startOffset).fill(null),...Array.from({length:daysInMonth},(_,i)=>i+1)];
  while(cells.length%7!==0) cells.push(null);

  const selDate = value ? fromISO(value) : null;
  const todayStart = sod(TODAY_SIM);

  const dayState=(day:number):{type:'past'|'ok'|'fraud'|'selected'|'today'}=>{
    const d = sod(new Date(vy,vm,day));
    if(selDate&&d.getTime()===sod(selDate).getTime()) return {type:'selected'};
    if(d.getTime()===todayStart.getTime()) return {type:'today'};
    if(d<todayStart) return {type:'past'};
    if(maxDate&&d>sod(maxDate)) return {type:'fraud'};
    return {type:'ok'};
  };
  const handleDay=(day:number)=>{
    const st=dayState(day);
    if(st.type==='past'||st.type==='fraud') return;
    onChange(toISO(new Date(vy,vm,day))); setOpen(false);
  };
  const prevM=()=>{if(vm===0){setVy(y=>y-1);setVm(11);}else setVm(m=>m-1);};
  const nextM=()=>{if(vm===11){setVy(y=>y+1);setVm(0);}else setVm(m=>m+1);};
  const maxDays = maxDate?Math.round((sod(maxDate).getTime()-todayStart.getTime())/86400000):null;
  const displayText = selDate?ddmmyyyy(selDate):'';

  return (
    <div ref={ref} style={{position:'relative',marginBottom:10}}>
      <div style={{fontSize:11,fontWeight:700,color:C.muted,textTransform:'uppercase',letterSpacing:'.5px',marginBottom:5}}>{label}</div>
      <button onClick={()=>setOpen(o=>!o)}
        style={{width:'100%',padding:'8px 12px',borderRadius:8,cursor:'pointer',
          border:`1.5px solid ${open||displayText?C.blue:C.border}`,
          background:open?'#f0f5ff':C.white,fontSize:13,fontWeight:displayText?600:400,
          color:displayText?C.primary:C.muted,display:'flex',alignItems:'center',justifyContent:'space-between',textAlign:'left'}}>
        <span>{displayText||'Выберите дату...'}</span>
        <CalendarIcon size={14} style={{color:C.blue,flexShrink:0}}/>
      </button>
      {maxDays!==null&&(
        <div style={{fontSize:11,marginTop:4,display:'flex',alignItems:'center',gap:4,color:maxDays<=2?C.red:maxDays<=5?C.orange:C.muted}}>
          <AlertTriangle size={11}/>
          Допустимый срок: до {ddmmyyyy(maxDate!)} ({maxDays} {maxDays===1?'день':maxDays<5?'дня':'дней'})
        </div>
      )}
      {open&&(
        <div style={{position:'absolute',left:0,top:'calc(100% + 6px)',zIndex:200,
          background:C.white,borderRadius:14,border:`1px solid ${C.border}`,
          boxShadow:'0 10px 36px rgba(0,0,0,.16)',padding:14,width:264}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
            <button onClick={prevM} style={{width:28,height:28,borderRadius:7,border:`1px solid ${C.border}`,background:'none',cursor:'pointer',fontSize:16,color:C.second,display:'flex',alignItems:'center',justifyContent:'center'}}>‹</button>
            <span style={{fontSize:13,fontWeight:700,color:C.primary}}>{MONTHS_RU[vm]} {vy}</span>
            <button onClick={nextM} style={{width:28,height:28,borderRadius:7,border:`1px solid ${C.border}`,background:'none',cursor:'pointer',fontSize:16,color:C.second,display:'flex',alignItems:'center',justifyContent:'center'}}>›</button>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:1,marginBottom:3}}>
            {DAYS_RU.map(d=><div key={d} style={{textAlign:'center',fontSize:10,fontWeight:700,color:C.muted,padding:'2px 0'}}>{d}</div>)}
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:1}}>
            {cells.map((day,i)=>{
              if(day===null) return <div key={i}/>;
              const st=dayState(day);
              const disabled=st.type==='past'||st.type==='fraud';
              const isFraud=st.type==='fraud';
              const isSelected=st.type==='selected';
              const isTod=st.type==='today';
              return (
                <button key={i} onClick={()=>handleDay(day)}
                  title={isFraud?`Превышает лимит SLA (до ${ddmmyyyy(maxDate!)})`:undefined}
                  style={{height:32,borderRadius:7,border:isTod&&!isSelected?`2px solid ${C.blue}`:'none',
                    cursor:disabled?'not-allowed':'pointer',fontSize:12,fontWeight:isSelected||isTod?700:400,
                    background:isSelected?C.blue:isFraud?'#fff5f5':'transparent',
                    color:isSelected?'#fff':isFraud?'#fca5a5':st.type==='past'?'#d1d5db':isTod?C.blue:C.primary,
                    position:'relative',transition:'background .1s'}}
                  onMouseEnter={e=>{if(!disabled)(e.currentTarget as HTMLElement).style.background=isSelected?C.blue:'#f0f5ff';}}
                  onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background=isSelected?C.blue:isFraud?'#fff5f5':'transparent';}}>
                  {day}
                  {isFraud&&<span style={{position:'absolute',bottom:2,left:'50%',transform:'translateX(-50%)',width:4,height:4,borderRadius:'50%',background:'#fca5a5'}}/>}
                </button>
              );
            })}
          </div>
          <div style={{marginTop:10,paddingTop:10,borderTop:`1px solid ${C.border}`,display:'flex',flexWrap:'wrap',gap:10,fontSize:10,color:C.muted}}>
            <span style={{display:'flex',alignItems:'center',gap:4}}><span style={{width:12,height:12,borderRadius:3,background:C.blueL,border:`1.5px solid ${C.blue}`,display:'inline-block'}}/> Сегодня</span>
            <span style={{display:'flex',alignItems:'center',gap:4}}><span style={{width:12,height:12,borderRadius:3,background:C.blue,display:'inline-block'}}/> Выбрано</span>
            {maxDate&&<span style={{display:'flex',alignItems:'center',gap:4}}><span style={{width:12,height:12,borderRadius:3,background:'#fff5f5',border:'1px solid #fca5a5',display:'inline-block'}}/> Вне лимита</span>}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Retry history display (reusable for both done + active) ───────────────────
function RetryHistory({retries,compact=false}:{retries:StepAttempt[];compact?:boolean}) {
  if(retries.length===0) return null;
  return (
    <div style={{
      borderRadius:9,overflow:'hidden',
      border:`1px solid ${C.orange}44`,
      marginBottom:compact?0:12,
    }}>
      {/* Header */}
      <div style={{background:C.orangeL,padding:'7px 12px',display:'flex',alignItems:'center',gap:7}}>
        <RotateCcw size={12} style={{color:C.orange}}/>
        <span style={{fontSize:11,fontWeight:700,color:C.orange}}>
          {compact?`Повторных попыток: ${retries.length}`:`Предыдущие попытки — ${retries.length} раз(а)`}
        </span>
      </div>
      {/* Attempt list */}
      <div style={{background:C.white,padding:'6px 12px',position:'relative'}}>
        {/* Vertical line */}
        {!compact&&retries.length>1&&(
          <div style={{position:'absolute',left:21,top:14,bottom:14,width:1.5,background:`${C.orange}33`,zIndex:0}}/>
        )}
        {retries.map((r,ri)=>(
          <div key={ri} style={{
            display:'flex',alignItems:'flex-start',gap:8,
            padding:'6px 0',
            borderBottom:ri<retries.length-1?`1px dashed ${C.border}`:'none',
            position:'relative',zIndex:1,
          }}>
            {/* Attempt number badge */}
            <span style={{
              width:21,height:21,borderRadius:'50%',
              background:C.orangeL,color:C.orange,border:`1.5px solid ${C.orange}`,
              fontSize:9,fontWeight:700,
              display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,marginTop:1,
            }}>{ri+1}</span>
            {/* Outcome + comment */}
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:12,fontWeight:600,color:C.orange,marginBottom:r.comment?2:0}}>{r.outcome}</div>
              {r.comment&&<div style={{fontSize:11,color:C.second,fontStyle:'italic'}}>{r.comment}</div>}
            </div>
            {/* Dates */}
            <div style={{flexShrink:0,textAlign:'right',minWidth:0}}>
              <div style={{fontSize:11,color:C.muted,whiteSpace:'nowrap'}}>🗓 {r.date}</div>
              {r.nextDate&&<div style={{fontSize:10,color:C.blue,whiteSpace:'nowrap'}}>→ {r.nextDate}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Step Row ──────────────────────────────────────────────────────────────────
function StepRow({step,isLast,isExpanded,onToggle,outcome,onSelect,
  nextDate,onNextDate,comment,onComment,onComplete,onRetry,justCompleted,justRetried,showBadge,showRetryBadge,stepRef}:{
  step:StepRecord; isLast:boolean; isExpanded:boolean; onToggle:()=>void;
  outcome:FunnelOutcome|null; onSelect:(o:FunnelOutcome)=>void;
  nextDate:string; onNextDate:(d:string)=>void;
  comment:string; onComment:(c:string)=>void;
  onComplete:()=>void; onRetry:()=>void;
  justCompleted:boolean; justRetried:boolean; showBadge:boolean; showRetryBadge:boolean;
  stepRef?:React.Ref<HTMLDivElement>;
}) {
  const fs = FUNNEL_STEPS[step.code];
  const ph = PHASE_STYLE[step.phase]??PHASE_STYLE.sales;
  const isDone   = step.status==='done';
  const isActive = step.status==='active';
  const isPend   = step.status==='pending';

  const OC_ICON:{[k:string]:string}={green:'✅',orange:'🔄',red:'❌'};
  const OC_BG:{[k:string]:string}  ={green:C.greenL,orange:C.orangeL,red:C.redL};
  const OC_CLR:{[k:string]:string} ={green:C.green, orange:C.orange, red:C.red};

  const isTerminal = outcome?isTerminalCode(outcome.nextCode):false;
  const isSelfLoop = outcome?(outcome.color==='orange'&&outcome.nextCode===step.code):false;
  const effectiveMaxDate = outcome
    ? (isTerminal ? null : getMaxDate(step.code, outcome.color))
    : null;

  const retryCount = step.retries?.length??0;
  const canDone = !!(outcome&&(isTerminal||nextDate));
  const canRetry = !!(isSelfLoop&&nextDate&&comment.trim());

  return (
    <div ref={stepRef} style={{
      display:'flex',gap:10,opacity:isPend?0.4:1,
      ...(justCompleted?{animation:'newStepIn .5s ease both'}:{}),
    }}>
      {/* Track */}
      <div style={{display:'flex',flexDirection:'column',alignItems:'center',flexShrink:0}}>
        <div style={{
          width:26,height:26,borderRadius:'50%',flexShrink:0,
          display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:700,zIndex:1,
          ...(isDone  ?{background:C.greenL,border:`2px solid ${C.green}`,color:C.green}:{}),
          ...(isActive?{background:C.blueL, border:`2px solid ${C.blue}`, color:C.blue,animation:'stepPulse 2s infinite'}:{}),
          ...(isPend  ?{background:C.gray,  border:`1.5px solid ${C.border}`,color:C.muted}:{}),
        }}>
          {isDone?'✓':isActive?'●':'○'}
        </div>
        {!isLast&&<div style={{flex:1,width:2,background:isDone?C.green:C.border,minHeight:20,marginTop:2,borderRadius:1}}/>}
      </div>

      {/* Content */}
      <div style={{flex:1,paddingBottom:isLast?0:16,minWidth:0}}>

        {/* ── DONE ── */}
        {isDone&&(
          <>
            {/* Short row — always visible */}
            <div style={{display:'flex',alignItems:'center',gap:6,cursor:'pointer',padding:'2px 0',flexWrap:'nowrap'}} onClick={onToggle}>
              <span style={{fontSize:12,fontWeight:500,color:C.second,flex:1,minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{step.label}</span>
              <span style={{fontSize:10,padding:'1px 7px',borderRadius:20,background:ph.bg,color:ph.color,fontWeight:600,flexShrink:0}}>{step.shortLabel}</span>
              {/* Retry badge */}
              {retryCount>0&&(
                <span style={{display:'inline-flex',alignItems:'center',gap:3,fontSize:10,padding:'1px 8px',borderRadius:20,background:C.orangeL,color:C.orange,fontWeight:700,flexShrink:0}}>
                  <RotateCcw size={9}/>×{retryCount}
                </span>
              )}
              {step.outcomeColor&&(
                <span style={{fontSize:11,padding:'1px 7px',borderRadius:20,background:OC_BG[step.outcomeColor],color:OC_CLR[step.outcomeColor],fontWeight:600,flexShrink:0}}>
                  {OC_ICON[step.outcomeColor]} {step.outcome}
                </span>
              )}
              <span style={{fontSize:10,color:C.muted,flexShrink:0,whiteSpace:'nowrap'}}>{step.startDate} → {step.doneDate}</span>
              <Lock size={10} style={{color:C.muted,flexShrink:0}}/>
              <span style={{color:C.muted,fontSize:13,flexShrink:0}}>{isExpanded?'▾':'▸'}</span>
            </div>

            {/* Expanded detail */}
            {isExpanded&&(
              <div style={{background:'#fafbfd',borderRadius:10,padding:'12px 14px',border:`1px solid ${C.border}`,marginTop:6}}>

                {/* ── Retry mini-timeline ── */}
                {retryCount>0&&(
                  <div style={{marginBottom:12}}>
                    <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px',
                      color:C.orange,marginBottom:8,display:'flex',alignItems:'center',gap:6}}>
                      <RotateCcw size={10}/> Повторные попытки — {retryCount}
                    </div>
                    {/* Attempt items with relative timeline line */}
                    <div style={{position:'relative'}}>
                      {retryCount>1&&(
                        <div style={{position:'absolute',left:10,top:14,bottom:14,width:1.5,background:`${C.orange}33`,zIndex:0}}/>
                      )}
                      {step.retries!.map((r,ri)=>(
                        <div key={ri} style={{display:'flex',gap:9,alignItems:'flex-start',marginBottom:ri<retryCount-1?6:0,position:'relative',zIndex:1}}>
                          {/* Number dot */}
                          <div style={{
                            width:21,height:21,borderRadius:'50%',
                            background:C.orangeL,border:`1.5px solid ${C.orange}`,
                            display:'flex',alignItems:'center',justifyContent:'center',
                            fontSize:9,fontWeight:700,color:C.orange,flexShrink:0,marginTop:1,
                          }}>{ri+1}</div>
                          {/* Card */}
                          <div style={{flex:1,background:C.white,borderRadius:7,padding:'6px 10px',border:`1px solid ${C.orange}33`,minWidth:0}}>
                            <div style={{display:'flex',alignItems:'center',gap:6,flexWrap:'wrap',marginBottom:r.comment?3:0}}>
                              <span style={{fontSize:11,fontWeight:600,color:C.orange}}>{r.outcome}</span>
                              <span style={{fontSize:10,color:C.muted,marginLeft:'auto',whiteSpace:'nowrap'}}>🗓 {r.date}</span>
                              {r.nextDate&&<span style={{fontSize:10,color:C.blue,whiteSpace:'nowrap'}}>→ {r.nextDate}</span>}
                            </div>
                            {r.comment&&<div style={{fontSize:11,color:C.second,fontStyle:'italic'}}>{r.comment}</div>}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Divider to final result */}
                    <div style={{display:'flex',alignItems:'center',gap:8,margin:'10px 0 8px'}}>
                      <div style={{flex:1,height:1,background:C.border}}/>
                      <span style={{fontSize:10,fontWeight:700,color:C.muted,textTransform:'uppercase',letterSpacing:'.4px'}}>Итоговый ре��ультат</span>
                      <div style={{flex:1,height:1,background:C.border}}/>
                    </div>
                  </div>
                )}

                {/* Dates */}
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginBottom:step.comment?8:0}}>
                  {([['Начало',step.startDate],['Завершено',step.doneDate],['Дедлайн',step.deadline]] as [string,string|null][]).map(([lbl,val])=>(
                    <div key={lbl}>
                      <div style={{fontSize:10,fontWeight:700,color:C.muted,textTransform:'uppercase',letterSpacing:'.4px',marginBottom:2}}>{lbl}</div>
                      <div style={{fontSize:12,color:C.primary}}>{val??'—'}</div>
                    </div>
                  ))}
                </div>
                {step.comment&&(
                  <div style={{fontSize:12,color:C.second,fontStyle:'italic',padding:'7px 0',borderTop:`1px solid ${C.border}`}}>💬 {step.comment}</div>
                )}
                {step.nextCode&&!isTerminalCode(step.nextCode)&&(
                  <div style={{display:'flex',alignItems:'center',gap:4,fontSize:11,color:C.blue,marginTop:step.comment?6:4}}>
                    <ChevronRight size={11}/> {fs?.outcomes.find(o=>o.nextCode===step.nextCode)?.nextLabel??step.nextCode}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ── ACTIVE ── */}
        {isActive&&(
          <>
            <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:10}}>
              <span style={{fontSize:13,fontWeight:700,color:C.primary,flex:1}}>{step.label}</span>
              {showBadge&&(
                <span style={{
                  display:'inline-flex',alignItems:'center',gap:4,
                  fontSize:10,padding:'2px 8px',borderRadius:20,
                  background:'#eaf1fb',color:'#1E4D8C',fontWeight:600,
                  flexShrink:0,letterSpacing:'.4px',
                  border:'1px solid rgba(30,77,140,0.28)',
                  animation:'newBadgeFlicker 1.6s ease-in-out infinite',
                }}>
                  ✦ НОВЫЙ ШАГ
                </span>
              )}
              {showRetryBadge&&(
                <span style={{
                  display:'inline-flex',alignItems:'center',gap:4,
                  fontSize:10,padding:'2px 8px',borderRadius:20,
                  background:'#fff7ed',color:C.orange,fontWeight:600,
                  flexShrink:0,letterSpacing:'.4px',
                  border:`1px solid ${C.orange}55`,
                  animation:'newBadgeFlicker 1.6s ease-in-out infinite',
                }}>
                  ✦ ПОПЫТКА #{retryCount}
                </span>
              )}
              <span style={{fontSize:10,padding:'1px 7px',borderRadius:20,background:ph.bg,color:ph.color,fontWeight:600,flexShrink:0}}>{step.shortLabel}</span>
              <span style={{fontSize:10,padding:'1px 7px',borderRadius:20,background:'#f0f4ff',color:C.blue,fontWeight:600,flexShrink:0}}>{fs?.role}</span>
            </div>

            {/* Accumulated retry history for active step */}
            {retryCount>0&&<RetryHistory retries={step.retries!}/>}

            {/* ── Compact success banner — sits above outcome panel, doesn't replace it */}
            {justCompleted&&(
              <div style={{display:'flex',alignItems:'center',gap:8,padding:'8px 12px',borderRadius:8,
                background:C.greenL,border:`1px solid ${C.green}`,marginBottom:10,
                animation:'newStepIn .35s ease'}}>
                <span style={{fontSize:14}}>✅</span>
                <span style={{fontSize:12,fontWeight:600,color:C.green,flex:1}}>
                  Предыдущий шаг завершён. Заполните данные нового шага ниже.
                </span>
              </div>
            )}

            {/* ── Compact retry banner — sits above outcome panel */}
            {justRetried&&(
              <div style={{display:'flex',alignItems:'center',gap:8,padding:'8px 12px',borderRadius:8,
                background:C.orangeL,border:`1px solid ${C.orange}`,marginBottom:10}}>
                <RotateCcw size={14} style={{color:C.orange}}/>
                <span style={{fontSize:12,fontWeight:600,color:C.orange}}>
                  Попытка #{retryCount} зафиксирована. Следующий контакт запланирован.
                </span>
              </div>
            )}

            {/* Outcome panel — hidden while retry badge is active */}
            {!showRetryBadge&&<div style={{background:'#f0f5ff',borderRadius:10,padding:'14px',border:`1.5px solid ${C.blueL}`,
              ...(justCompleted?{boxShadow:`0 0 0 2px ${C.blue}33`}:{})}}>

                {/* Outcome buttons */}
                <div style={{fontSize:11,fontWeight:700,color:C.muted,textTransform:'uppercase',letterSpacing:'.5px',marginBottom:8}}>Выберите результат:</div>
                <div style={{display:'flex',flexDirection:'column',gap:5,marginBottom:12}}>
                  {fs?.outcomes.map(o=>{
                    const selfLoop = o.color==='orange'&&o.nextCode===step.code;
                    const terminal = isTerminalCode(o.nextCode);
                    const oc:{border:string;bg:string;text:string;icon:string}={
                      green:{border:C.green,bg:C.greenL,text:C.green,icon:'✅'},
                      orange:{border:C.orange,bg:C.orangeL,text:C.orange,icon:'🔄'},
                      red:{border:C.red,bg:C.redL,text:C.red,icon:'❌'},
                    }[o.color];
                    const sel = outcome?.title===o.title;
                    return (
                      <button key={o.title} onClick={()=>onSelect(o)}
                        style={{display:'flex',alignItems:'center',justifyContent:'space-between',
                          padding:'9px 13px',borderRadius:8,cursor:'pointer',textAlign:'left',
                          border:`1.5px solid ${sel?oc.border:C.border}`,
                          background:sel?oc.bg:C.white,transition:'all .12s'}}>
                        <div style={{display:'flex',alignItems:'center',gap:7}}>
                          <span style={{fontSize:14}}>{oc.icon}</span>
                          <span style={{fontSize:12,fontWeight:sel?700:500,color:sel?oc.text:C.primary}}>{o.title}</span>
                        </div>
                        <div style={{display:'flex',alignItems:'center',gap:5,flexShrink:0}}>
                          {selfLoop&&<span style={{fontSize:10,padding:'1px 6px',borderRadius:20,background:'#fff7ed',color:C.orange,fontWeight:600,border:`1px solid ${C.orange}44`}}>повтор</span>}
                          {terminal&&<span style={{fontSize:10,padding:'1px 6px',borderRadius:20,background:C.gray,color:C.muted,fontWeight:600}}>авто</span>}
                          <span style={{fontSize:10,color:C.muted,maxWidth:100,textAlign:'right'}}>{o.nextLabel}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Date picker or auto-date */}
                {outcome&&(
                  isTerminal?(
                    <div style={{padding:'8px 12px',borderRadius:8,background:C.gray,border:`1px solid ${C.border}`,marginBottom:10}}>
                      <div style={{fontSize:11,color:C.muted,marginBottom:2}}>Дата завершения:</div>
                      <div style={{fontSize:13,fontWeight:600,color:C.primary}}>
                        📅 {ddmmyyyy(TODAY_SIM)} <span style={{fontSize:11,color:C.muted,fontWeight:400}}>(проставлено автоматически)</span>
                      </div>
                    </div>
                  ):(
                    <CalendarPicker
                      value={nextDate} onChange={onNextDate}
                      maxDate={effectiveMaxDate}
                      stepCode={step.code} outcomeColor={outcome.color}
                      label={isSelfLoop
                        ?`🔄 Дата повторного контакта (попытка #${retryCount+1}):`
                        :outcome.color==='orange'
                          ?'⚠ Дата следу���щего шага (обязательно):'
                          :'📅 Дата следующего шага (обязательно):'}
                    />
                  )
                )}

                {/* Comment */}
                {outcome&&(
                  <div style={{marginBottom:12}}>
                    <div style={{fontSize:11,fontWeight:700,color:C.muted,textTransform:'uppercase',letterSpacing:'.5px',marginBottom:5}}>
                      Комментарий {isSelfLoop?<span style={{color:C.orange}}>— обязателен для повтора:</span>:'(необязательно):'}
                    </div>
                    <textarea value={comment} onChange={e=>onComment(e.target.value)}
                      placeholder={isSelfLoop
                        ?'Что произошло? Причина недозвона, договорённость...'
                        :'��то произошло? Ключевые договорённости...'}
                      rows={2}
                      style={{width:'100%',padding:'8px 10px',borderRadius:7,outline:'none',fontSize:12,
                        border:`1.5px solid ${isSelfLoop&&!comment.trim()?C.orange:C.border}`,
                        background:C.white,color:C.primary,resize:'none',boxSizing:'border-box',fontFamily:'inherit'}}/>
                  </div>
                )}

                {/* CTA button — retry vs complete */}
                {isSelfLoop?(
                  <button onClick={canRetry?onRetry:undefined} disabled={!canRetry}
                    style={{width:'100%',padding:'10px',borderRadius:8,border:'none',
                      cursor:canRetry?'pointer':'not-allowed',fontSize:13,fontWeight:700,transition:'all .15s',
                      display:'flex',alignItems:'center',justifyContent:'center',gap:7,
                      background:canRetry?C.orange:C.border,color:canRetry?'#fff':C.muted}}>
                    <RotateCcw size={14}/>
                    {!nextDate?'← Укажите дату следующего контакта'
                      :!comment.trim()?'← Добавьте комментарий к попытке'
                      :`Зафиксировать попытку #${retryCount+1}`}
                  </button>
                ):(
                  <button onClick={canDone?onComplete:undefined} disabled={!canDone}
                    style={{width:'100%',padding:'10px',borderRadius:8,border:'none',
                      cursor:canDone?'pointer':'not-allowed',fontSize:13,fontWeight:700,transition:'all .15s',
                      background:canDone?C.blue:C.border,color:canDone?'#fff':C.muted}}>
                    {!outcome?'← Выберите результат'
                      :(!nextDate&&!isTerminal)?'← Укажите дату следующего шага'
                      :'Завершить шаг →'}
                  </button>
                )}
              </div>}
          </>
        )}

        {/* ── PENDING ── */}
        {isPend&&(
          <div style={{display:'flex',alignItems:'center',gap:6,padding:'2px 0'}}>
            <span style={{fontSize:12,color:C.muted,flex:1}}>{step.label}</span>
            <span style={{fontSize:10,padding:'1px 7px',borderRadius:20,background:C.gray,color:C.muted,fontWeight:600}}>{step.shortLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Entity card (sidebar) ─────────────────────────────────────────────────────
function EntityCard({task,onClick}:{task:ParentalTask;onClick:()=>void}) {
  const client = task.linkedClientId?allClients.find(c=>c.id===task.linkedClientId):null;
  const lead   = task.linkedLeadId  ?allLeads.find(l=>l.id===task.linkedLeadId)    :null;

  const hoverStyle = {
    cursor:'pointer',
    transition:'box-shadow .15s,border-color .15s',
  };

  if(client){
    const seg=SEGMENTS_MAP[client.segment];
    const st =CLIENT_STATUSES_MAP[client.status];
    return (
      <Block style={{...hoverStyle}}
        onClick={onClick}
        onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.boxShadow='0 4px 16px rgba(30,77,140,.14)';(e.currentTarget as HTMLElement).style.borderColor=C.blue;}}
        onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.boxShadow='0 1px 3px rgba(0,0,0,.06)';(e.currentTarget as HTMLElement).style.borderColor=C.border;}}
      >
        <SecLabel>
          Клиен��
          <span style={{marginLeft:'auto',fontSize:10,color:C.blue,fontWeight:600,display:'flex',alignItems:'center',gap:3}}>
            <ChevronRight size={11}/>Открыть
          </span>
        </SecLabel>
        <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:8}}>
          <span style={{fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:20,background:'#DCFCE7',color:'#16A34A'}}>КЛТ</span>
          <span style={{fontFamily:'monospace',fontSize:10,color:C.muted}}>{client.id}</span>
        </div>
        <div style={{fontSize:13,fontWeight:700,color:C.primary,marginBottom:6,lineHeight:1.3}}>{client.name}</div>
        <ContactRow icon={<Phone size={12}/>} text={client.phone} href={`tel:${client.phone}`}/>
        <ContactRow icon={<Mail size={12}/>}  text={client.email} href={`mailto:${client.email}`}/>
        <ContactRow icon={<MapPin size={12}/>} text={client.city}/>
        <div style={{height:1,background:C.border,margin:'8px 0'}}/>
        <div style={{display:'flex',flexWrap:'wrap',gap:5,marginBottom:8}}>
          {seg&&<Badge color={seg.color} bg={seg.bg}>{seg.label}</Badge>}
          {st &&<Badge color={st.color}  bg={st.bg}  dot>{st.label}</Badge>}
        </div>
        <Field label="Полисов"      value={<span style={{fontWeight:700,color:C.primary}}>{client.policies}</span>}/>
        <Field label="Сумма полисов"value={<span style={{fontWeight:700,color:C.green}}>{client.amount.toLocaleString('ru')} ₸</span>}/>
        <Field label="Продление"    value={<span style={{color:C.blue}}>{client.nextRenewal}</span>}/>
      </Block>
    );
  }
  if(lead){
    const st=LEAD_STATUSES_MAP[lead.status];
    return (
      <Block style={{...hoverStyle}}
        onClick={onClick}
        onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.boxShadow='0 4px 16px rgba(30,77,140,.14)';(e.currentTarget as HTMLElement).style.borderColor=C.blue;}}
        onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.boxShadow='0 1px 3px rgba(0,0,0,.06)';(e.currentTarget as HTMLElement).style.borderColor=C.border;}}
      >
        <SecLabel>
          Лид
          <span style={{marginLeft:'auto',fontSize:10,color:C.blue,fontWeight:600,display:'flex',alignItems:'center',gap:3}}>
            <ChevronRight size={11}/>Открыть
          </span>
        </SecLabel>
        <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:8}}>
          <span style={{fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:20,background:'#E0F2FE',color:'#0284C7'}}>ЛИД</span>
          <span style={{fontFamily:'monospace',fontSize:10,color:C.muted}}>{lead.id}</span>
        </div>
        <div style={{fontSize:13,fontWeight:700,color:C.primary,marginBottom:6,lineHeight:1.3}}>{lead.name}</div>
        <ContactRow icon={<Phone size={12}/>} text={lead.phone} href={`tel:${lead.phone}`}/>
        <ContactRow icon={<Mail size={12}/>}  text={lead.email} href={`mailto:${lead.email}`}/>
        <div style={{height:1,background:C.border,margin:'8px 0'}}/>
        <div style={{display:'flex',flexWrap:'wrap',gap:5,marginBottom:8}}>
          {st&&<Badge color={st.color} bg={st.bg} dot>{st.label}</Badge>}
          <Badge color="#1E4D8C" bg="#EFF6FF">{lead.product}</Badge>
        </div>
        <Field label="Этап"       value={lead.stage}/>
        <Field label="Источник"   value={lead.source}/>
        <Field label="Бюджет"     value={<span style={{color:C.second,fontSize:11}}>{lead.budget}</span>}/>
        <Field label="Сумма сделки" value={<span style={{fontWeight:700,color:C.blue}}>{lead.amount.toLocaleString('ru')} ₸</span>}/>
      </Block>
    );
  }
  return null;
}

// ── Confirmation Modal (Irreversible Action Warning) ──────────────────────────
function ConfirmFinalizeModal({
  outcome,
  nextLabel,
  onCancel,
  onConfirm,
}: {
  outcome: FunnelOutcome;
  nextLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const isTerminal = isTerminalCode(outcome.nextCode);
  const OC_ICON: Record<string, string> = { green: '✅', orange: '🔄', red: '❌' };
  const OC_CLR_MAP: Record<string, string>  = { green: C.green, orange: C.orange, red: C.red };
  const ocColor = OC_CLR_MAP[outcome.color] ?? C.blue;

  return (
    <>
      <style>{`
        @keyframes confirmModalBackdrop { from { opacity: 0; } to { opacity: 1; } }
        @keyframes confirmModalSlide    { from { transform: translateY(18px) scale(.97); opacity: 0; } to { transform: none; opacity: 1; } }
      `}</style>

      {/* Backdrop */}
      <div
        onClick={onCancel}
        style={{
          position: 'fixed', inset: 0, zIndex: 200,
          background: 'rgba(10,20,50,.45)', backdropFilter: 'blur(3px)',
          animation: 'confirmModalBackdrop .18s ease',
        }}
      />

      {/* Dialog */}
      <div style={{
        position: 'fixed', zIndex: 201,
        top: '50%', left: '50%',
        transform: 'translate(-50%,-50%)',
        width: 460, maxWidth: 'calc(100vw - 32px)',
        background: C.white, borderRadius: 18,
        boxShadow: '0 24px 80px rgba(0,0,0,.22)',
        padding: '28px 28px 24px',
        animation: 'confirmModalSlide .22s cubic-bezier(.34,1.28,.64,1)',
        fontFamily: "'Inter', sans-serif",
      }}>

        {/* Header — icon + title */}
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 18 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12, flexShrink: 0,
            background: '#FFF3CD', border: '1.5px solid #F59E0B',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <ShieldAlert size={22} style={{ color: '#B45309' }} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.primary, marginBottom: 4 }}>
              Подтверждение фиксации результата
            </div>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              fontSize: 11, fontWeight: 600, padding: '2px 9px', borderRadius: 20,
              background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A',
            }}>
              ⚠ Необратимое действие
            </div>
          </div>
        </div>

        {/* Warning text */}
        <div style={{
          background: '#FFFBEB', borderRadius: 10, border: '1.5px solid #FDE68A',
          padding: '14px 16px', marginBottom: 18, lineHeight: 1.6,
        }}>
          <div style={{ fontSize: 13, color: C.primary, marginBottom: 8 }}>
            После подтверждения <strong>изменить результат будет невозможно</strong>. Это действие
            зафиксирует текущий этап и переведёт сде��ку на следующий шаг воронки.
          </div>
          <div style={{ fontSize: 12, color: C.second }}>
            Убедитесь, что все данные введены корректно, прежде чем продолжить.
          </div>
        </div>

        {/* What will happen */}
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.5px', color: C.muted, marginBottom: 10 }}>
            Что произойдёт:
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* Current step closed */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 9, background: C.gray, border: `1px solid ${C.border}` }}>
              <span style={{ fontSize: 13 }}>🔒</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: C.second }}>Текущий шаг будет закрыт с результатом:</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 3 }}>
                  <span style={{ fontSize: 13 }}>{OC_ICON[outcome.color]}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: ocColor }}>{outcome.title}</span>
                </div>
              </div>
            </div>

            {/* Arrow */}
            <div style={{ display: 'flex', justifyContent: 'center', color: C.muted, fontSize: 16 }}>↓</div>

            {/* Next step opens */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 12px', borderRadius: 9,
              background: isTerminal ? C.redL : '#F0F9FF',
              border: `1px solid ${isTerminal ? C.red + '66' : '#BAE6FD'}`,
            }}>
              <span style={{ fontSize: 13 }}>{isTerminal ? (outcome.nextCode === 'END_OK' ? '🏆' : '❌') : '🚀'}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: C.second }}>
                  {isTerminal ? 'Сделка будет закрыта:' : 'Будет открыт следующий шаг:'}
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: isTerminal ? C.red : C.blue, marginTop: 3 }}>
                  {nextLabel}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={onCancel}
            style={{
              flex: 1, padding: '10px 0', borderRadius: 9,
              border: `1.5px solid ${C.border}`, background: C.white,
              fontSize: 13, fontWeight: 600, color: C.second, cursor: 'pointer',
              transition: 'all .12s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = C.gray; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = C.white; }}
          >
            Отмена
          </button>
          <button
            onClick={onConfirm}
            style={{
              flex: 2, padding: '10px 0', borderRadius: 9,
              border: 'none',
              background: 'linear-gradient(135deg, #1E4D8C 0%, #2563EB 100%)',
              fontSize: 13, fontWeight: 700, color: '#fff', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              boxShadow: '0 4px 14px rgba(30,77,140,.35)',
              transition: 'all .12s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '.88'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1'; }}
          >
            <ShieldAlert size={14} />
            Подтвердить и продолжить
          </button>
        </div>
      </div>
    </>
  );
}

// ── Main panel ────────────────────────────────────────────────────────────────
export function TaskDetailPanel({task,rightOffset=0,onClose,inline=false}:{
  task:ParentalTask; rightOffset?:number; onClose:()=>void; inline?:boolean;
}) {
  const { role } = useRole();
  void role; // role kept for potential future use

  const [localTask,setLocalTask] = useState(()=>({
    ...task,
    steps:(task.steps ?? []).map(s=>({...s,retries:s.retries?[...s.retries]:undefined})),
  }));
  const [outcome,setOutcome]     = useState<FunnelOutcome|null>(null);
  const [nextDate,setNextDate]   = useState('');
  const [commentInput,setComment]= useState('');
  const [justDone,setJustDone]   = useState(false);
  const [showNewBadge,setShowNewBadge] = useState(false);
  const [justRetried,setJustRetried] = useState(false);
  const [showRetryBadge,setShowRetryBadge] = useState(false);
  /** Controls the irreversible-action confirmation modal */
  const [showConfirmModal,setShowConfirmModal] = useState(false);

  const [expandedSteps,setExpandedSteps] = useState<Set<number>>(new Set());
  const [allExpanded,setAllExpanded]     = useState(false);
  const [showPending,setShowPending]     = useState(true);

  /** Entity overlay: open the linked client or lead in a stacked panel */
  const [entityOverlay,setEntityOverlay] = useState<{type:'client';data:Client}|{type:'lead';data:Lead}|null>(null);
  const openEntityOverlay=()=>{
    const client = localTask.linkedClientId?allClients.find(c=>c.id===localTask.linkedClientId):null;
    const lead   = localTask.linkedLeadId  ?allLeads.find(l=>l.id===localTask.linkedLeadId)    :null;
    if(client) setEntityOverlay({type:'client',data:client});
    else if(lead) setEntityOverlay({type:'lead',data:lead});
  };

  /** Refs for auto-scroll to new active step after funnel advance */
  const scrollBodyRef  = useRef<HTMLDivElement>(null);
  const activeStepRef  = useRef<HTMLDivElement>(null);
  /** Tracks the active step code so we can detect when it changes */
  const prevActiveCode = useRef<string>('');

  const doneSteps  = (localTask.steps ?? []).filter(s=>s.status==='done');
  const totalSteps = (localTask.steps ?? []).length;
  const pct = Math.round((doneSteps.length/Math.max(totalSteps,1))*100);
  const pr    = PRIORITY_MAP[localTask.priority]??{label:localTask.priority,bg:C.gray,color:C.muted};
  const phase = PHASE_STYLE[localTask.currentStepPhase]??PHASE_STYLE.sales;

  const isTerminal = outcome?isTerminalCode(outcome.nextCode):false;
  const activeStep = (localTask.steps ?? []).find(s=>s.status==='active');
  const isSelfLoop = outcome?(outcome.color==='orange'&&outcome.nextCode===activeStep?.code):false;

  const toggleStep=(i:number)=>setExpandedSteps(prev=>{const n=new Set(prev);n.has(i)?n.delete(i):n.add(i);return n;});
  const toggleAll=()=>{
    if(allExpanded){setExpandedSteps(new Set());setAllExpanded(false);}
    else{
      const idxs=(localTask.steps ?? []).map((s,i)=>s.status==='done'?i:-1).filter(i=>i>=0);
      setExpandedSteps(new Set(idxs));setAllExpanded(true);
    }
  };

  const mgrInit = localTask.manager.split(' ').map(w=>w[0]).join('');

  /** Orange self-loop: log attempt, keep step active, update deadline */
  const handleRetry=()=>{
    if(!outcome||!nextDate||!commentInput.trim()) return;
    const TODAY_STR='20.02.2026';
    const nextDateDisplay = isoToDisplay(nextDate);
    const attempt:StepAttempt = {
      date:TODAY_STR, outcome:outcome.title, outcomeColor:'orange',
      nextDate:nextDateDisplay, comment:commentInput.trim(),
    };
    setLocalTask(prev=>({
      ...prev,
      deadline:nextDateDisplay,
      steps:prev.steps.map(s=>
        s.status==='active'
          ?{...s,retries:[...(s.retries??[]),attempt],deadline:nextDateDisplay}
          :s
      ),
    }));
    setOutcome(null);setNextDate('');setComment('');
    setJustRetried(true);setTimeout(()=>setJustRetried(false),3000);
    setShowRetryBadge(true);setTimeout(()=>setShowRetryBadge(false),5_000);
  };

  /** Green / red / orange-to-different-step: complete and advance */
  const handleComplete=()=>{
    if(!outcome) return;
    const TODAY_STR='20.02.2026';
    let deadlineStr=TODAY_STR;
    if(!isTerminal&&nextDate) deadlineStr=isoToDisplay(nextDate);
    const newSteps=localTask.steps.map(s=>{
      if(s.status==='active') return {...s,status:'done' as const,outcome:outcome.title,outcomeColor:outcome.color,nextCode:outcome.nextCode,doneDate:TODAY_STR,comment:commentInput.trim()||s.comment};
      if(s.status==='pending'&&s.code===outcome.nextCode) return {...s,status:'active' as const,startDate:TODAY_STR,deadline:deadlineStr};
      return s;
    });
    const nextActive=newSteps.find(s=>s.status==='active');
    const newStatus=isTerminal?(outcome.nextCode==='END_OK'?'completed':'lost'):'active';
    setLocalTask(prev=>({...prev,steps:newSteps,
      currentStepCode:nextActive?.code??outcome.nextCode,
      currentStepLabel:nextActive?.label??outcome.nextLabel,
      currentStepPhase:nextActive?.phase??prev.currentStepPhase,
      deadline:nextActive?.deadline??deadlineStr,
      overdue:false,status:newStatus as typeof prev.status,
    }));
    setOutcome(null);setNextDate('');setComment('');
    setJustDone(true);
    setShowNewBadge(true);
    setTimeout(()=>setShowNewBadge(false), 5_000); // badge flickers for 5 s
    // Auto-scroll to new active step after state settles
    setTimeout(()=>{
      if(activeStepRef.current){
        activeStepRef.current.scrollIntoView({behavior:'smooth',block:'start'});
      } else if(scrollBodyRef.current){
        scrollBodyRef.current.scrollTo({top:0,behavior:'smooth'});
      }
    },80);
    setTimeout(()=>setJustDone(false),6000);
  };

  /** Auto-scroll to the new active step whenever it changes after handleComplete */
  useEffect(()=>{
    const curCode = (localTask.steps ?? []).find(s=>s.status==='active')?.code ?? '';
    if(curCode && curCode !== prevActiveCode.current && prevActiveCode.current !== '') {
      // Scroll the body to top (active step is always sorted first)
      setTimeout(()=>{
        if(activeStepRef.current) {
          activeStepRef.current.scrollIntoView({ behavior:'smooth', block:'nearest' });
        } else if(scrollBodyRef.current) {
          scrollBodyRef.current.scrollTo({ top:0, behavior:'smooth' });
        }
      }, 60);
    }
    prevActiveCode.current = curCode;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[localTask.steps]);

  /** Shows confirmation modal before finalizing the step */
  const requestComplete=()=>{ setShowConfirmModal(true); };

  /** Select outcome AND auto-fill today's date */
  const handleSelectOutcome=(o:FunnelOutcome)=>{
    setOutcome(o);
    // Auto-paste today's date into the date field whenever an outcome is chosen
    setNextDate(toISO(TODAY_SIM));
  };

  return (
    <>
      <style>{`
        @keyframes taskPanelIn{from{transform:translateX(40px);opacity:0}to{transform:none;opacity:1}}
        @keyframes stepPulse{0%,100%{box-shadow:0 0 0 0 rgba(30,77,140,.35)}60%{box-shadow:0 0 0 7px rgba(30,77,140,0)}}
        @keyframes newStepIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
        @keyframes newStepDotPop{
          0%  {transform:scale(0.3);opacity:0;}
          55% {transform:scale(1.4);opacity:1;}
          78% {transform:scale(0.9);}
          100%{transform:scale(1);}
        }
        @keyframes newBadgeFlicker{
          0%,100%{opacity:1;}
          30%    {opacity:.15;}
          45%    {opacity:.85;}
          60%    {opacity:.1;}
          75%    {opacity:.9;}
        }
      `}</style>

      {/* ── Irreversible Action Confirmation Modal ── */}
      {showConfirmModal && outcome && (
        <ConfirmFinalizeModal
          outcome={outcome}
          nextLabel={outcome.nextLabel}
          onCancel={()=>setShowConfirmModal(false)}
          onConfirm={()=>{ setShowConfirmModal(false); handleComplete(); }}
        />
      )}

      {/* ── Stacked entity overlay (client / lead full card) ── */}
      {entityOverlay && (
        <>
          {/* Scrim — only covers the task panel area (not full viewport) */}
          <div
            onClick={()=>setEntityOverlay(null)}
            style={{
              position:'fixed',inset:0,zIndex:74,
              background:'rgba(10,20,50,.30)',
              backdropFilter:'blur(2px)',
              animation:'confirmModalBackdrop .18s ease',
            }}
          />
          <div style={{
            position:'fixed',right:0,top:0,height:'100%',zIndex:75,
            width:880,
            background:'#fff',
            borderLeft:`1px solid ${C.border}`,
            boxShadow:'-8px 0 40px rgba(0,0,0,.18)',
            display:'flex',flexDirection:'column',
            animation:'floatingEntityIn .2s cubic-bezier(.25,.8,.25,1)',
            fontFamily:"'Inter',sans-serif",
          }}>
            {entityOverlay.type==='client'
              ? <ClientCardDetail client={entityOverlay.data} onClose={()=>setEntityOverlay(null)}/>
              : <LeadCardDetail   lead={entityOverlay.data}   onClose={()=>setEntityOverlay(null)}/>
            }
          </div>
          <style>{`
            @keyframes floatingEntityIn {
              from { transform: translateX(32px); opacity: 0; }
              to   { transform: none; opacity: 1; }
            }
          `}</style>
        </>
      )}

      <div style={inline ? {
        height:'100%', display:'flex', flexDirection:'column',
        background:C.bg, fontFamily:"'Inter',sans-serif", fontSize:13, color:C.primary,
      } : {
        position:'fixed',right:rightOffset,top:0,height:'100%',zIndex:60,
        // When alongside another panel (rightOffset>0): stretch left to fill remaining viewport space
        // When standalone: fixed 880px width
        ...(rightOffset > 0 ? { left: 0 } : { width: 880 }),
        background:C.bg,borderLeft:`1px solid ${C.border}`,
        boxShadow:'-6px 0 40px rgba(0,0,0,.14)',display:'flex',flexDirection:'column',
        animation:'taskPanelIn .2s ease',fontFamily:"'Inter',sans-serif",fontSize:13,color:C.primary,
      }}>

        {/* Top bar */}
        <div style={{background:C.white,borderBottom:`1px solid ${C.border}`,padding:'0 24px',height:52,display:'flex',alignItems:'center',gap:12,flexShrink:0}}>
          <div style={{display:'flex',alignItems:'center',gap:6,fontSize:13,color:C.second}}>
            <span style={{color:C.blue,cursor:'pointer'}}>Задачи</span>
            <ChevronRight size={12} style={{color:C.muted}}/>
            <span style={{fontFamily:'monospace'}}>{localTask.id}</span>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:6,marginLeft:8}}>
            <Badge color={phase.color} bg={phase.bg}>{phase.label}</Badge>
            {localTask.status==='completed'&&<Badge color={C.green} bg={C.greenL}>✅ Завершено</Badge>}
            {localTask.status==='lost'&&<Badge color={C.red} bg={C.redL}>❌ Потеря</Badge>}
          </div>
          <div style={{marginLeft:'auto',display:'flex',gap:8}}>

            <button onClick={onClose} style={{width:32,height:32,borderRadius:6,border:`1px solid ${C.border}`,background:C.white,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:C.muted}}>
              <X size={14}/>
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div ref={scrollBodyRef} style={{flex:1,overflowY:'auto',padding:'20px 24px 40px',display:'flex',gap:16,alignItems:'flex-start'}}>

          {/* ── LEFT ── */}
          <div style={{flex:1,display:'flex',flexDirection:'column',gap:12,minWidth:0}}>

            {/* Header */}
            <Block>
              <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
                <span style={{fontFamily:'monospace',fontSize:11,color:C.muted}}>{localTask.id}</span>
                {localTask.overdue&&<Badge color={C.red} bg={C.redL}>⚠ Просрочена</Badge>}
              </div>
              <div style={{fontSize:18,fontWeight:700,color:C.primary,lineHeight:1.3,marginBottom:10}}>{localTask.name}</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:12}}>
                <Badge color={pr.color} bg={pr.bg}>⚡ {pr.label}</Badge>
                <Badge color="#1E4D8C" bg="#EFF6FF">📋 {localTask.product}</Badge>
                <Badge color={phase.color} bg={phase.bg}>{localTask.currentStepLabel}</Badge>
              </div>
              <div>
                <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:C.muted,marginBottom:4}}>
                  <span>Прогресс: {doneSteps.length} из {totalSteps} шагов</span>
                  <span style={{fontWeight:600}}>{pct}%</span>
                </div>
                <div style={{height:6,borderRadius:3,background:C.gray,overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${pct}%`,background:pct===100?C.green:C.blue,borderRadius:3,transition:'width .3s'}}/>
                </div>
              </div>
            </Block>

            {/* Timeline */}
            <Block>
              <SecLabel action={
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  {(()=>{
                    const pendCount=localTask.steps.filter(s=>s.status==='pending').length;
                    return pendCount>0?(
                      <button onClick={()=>setShowPending(p=>!p)}
                        style={{display:'flex',alignItems:'center',gap:4,background:'none',border:'none',cursor:'pointer',
                          color:showPending?C.muted:C.blue,fontSize:11,fontWeight:600,padding:0,whiteSpace:'nowrap'}}>
                        <span style={{fontSize:12}}>○</span>
                        {showPending?`Скрыть будущие (${pendCount})`:`Показать будущие (${pendCount})`}
                      </button>
                    ):null;
                  })()}
                  {localTask.steps.filter(s=>s.status==='pending').length>0&&doneSteps.length>0&&
                    <span style={{width:1,height:12,background:C.border,display:'inline-block'}}/>}
                  {doneSteps.length>0&&(
                    <button onClick={toggleAll}
                      style={{display:'flex',alignItems:'center',gap:4,background:'none',border:'none',cursor:'pointer',color:C.blue,fontSize:11,fontWeight:600,padding:0,whiteSpace:'nowrap'}}>
                      {allExpanded?<><ChevronsDownUp size={12}/> Свернуть все</>:<><ChevronsUpDown size={12}/> Развернуть все</>}
                    </button>
                  )}
                </div>
              }>
                Шаги воронки · {doneSteps.length}/{totalSteps} завершено
              </SecLabel>

              {(localTask.steps ?? [])
                .slice()
                .sort((a,b)=>{
                  // Active step always first (top)
                  if(a.status==='active') return -1;
                  if(b.status==='active') return 1;
                  const ai=FUNNEL_STEP_ORDER.indexOf(a.code);
                  const bi=FUNNEL_STEP_ORDER.indexOf(b.code);
                  // Pending steps: just above done, ascending (next upcoming first)
                  if(a.status==='pending'&&b.status==='pending') return ai-bi;
                  // Done steps: descending (most recently completed first)
                  if(a.status==='done'&&b.status==='done') return bi-ai;
                  // Pending before done
                  if(a.status==='pending') return -1;
                  if(b.status==='pending') return 1;
                  return 0;
                })
                .filter(s=>s.status!=='pending'||showPending)
                .map((step,_,arr)=>{
                  const origIdx=localTask.steps.indexOf(step);
                  return (
                    <StepRow
                      key={`${step.code}-${origIdx}`}
                      step={step}
                      isLast={step===arr[arr.length-1]}
                      isExpanded={expandedSteps.has(origIdx)}
                      onToggle={()=>toggleStep(origIdx)}
                      outcome={step.status==='active'?outcome:null}
                      onSelect={handleSelectOutcome}
                      nextDate={step.status==='active'?nextDate:''}
                      onNextDate={setNextDate}
                      comment={step.status==='active'?commentInput:''}
                      onComment={setComment}
                      onComplete={requestComplete}
                      onRetry={handleRetry}
                      justCompleted={step.status==='active'&&justDone}
                      showBadge={step.status==='active'&&showNewBadge}
                      showRetryBadge={step.status==='active'&&showRetryBadge}
                      justRetried={step.status==='active'&&justRetried}
                      stepRef={step.status==='active'?activeStepRef:undefined}
                    />
                  );
                })}
            </Block>
          </div>

          {/* ── RIGHT ── */}
          <div style={{width:212,flexShrink:0,display:'flex',flexDirection:'column',gap:12}}>
            <Block>
              <SecLabel>Ответственный</SecLabel>
              <div style={{display:'flex',alignItems:'center',gap:10}}>
                <div style={{width:36,height:36,borderRadius:'50%',background:MGR_BG[localTask.manager]??'#64748B',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,color:'#fff',flexShrink:0}}>
                  {mgrInit}
                </div>
                <div>
                  <div style={{fontSize:12,fontWeight:600,color:C.primary}}>{localTask.manager}</div>
                  <div style={{fontSize:11,color:C.muted}}>{MGR_ORG[localTask.manager]?.respRole ?? 'Менеджер продаж'}</div>
                </div>
              </div>
            </Block>

            <Block>
              <SecLabel>Ключевые даты</SecLabel>
              <Field label="Создана" value={localTask.createdAt}/>
              <Field label="Текущий дедайн" value={
                <span style={{color:localTask.overdue?C.red:C.primary,fontWeight:localTask.overdue?700:400}}>
                  {localTask.overdue?'⚠ ':''}{localTask.deadline}
                </span>
              }/>
            </Block>

            <EntityCard task={localTask} onClick={openEntityOverlay}/>

            {localTask.comment&&(
              <Block style={{background:'#fffbf0',borderColor:'#fde68a'}}>
                <SecLabel>Последний комментарий</SecLabel>
                <div style={{fontSize:12,color:C.second,lineHeight:1.6,fontStyle:'italic'}}>💬 {localTask.comment}</div>
              </Block>
            )}
          </div>
        </div>
      </div>
    </>
  );
}