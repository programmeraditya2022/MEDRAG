import { Link } from 'react-router-dom'
import {ArrowRight, Check, Clock3, FileScan, ScanLine, AudioLines, ChevronRight} from 'lucide-react'
import {useApp} from '../../context/AppContext'
import {AudioSpeakerButton} from '../../components/ui/AudioSpeakerButton'
import {weeklyAdherenceData} from '../../data/history'

export function DashboardPage(){
  const {patient,reminders,medications,caregivers,markReminderTaken,snoozeReminder}=useApp()
  const refills=medications.filter(m=>m.remainingQuantity<=m.refillThreshold)
  const contact=caregivers.find(c=>c.isPrimary)||caregivers[0]
  const done=reminders.filter(x=>x.status==='Taken').length
  const next=reminders.find(r=>r.status==='Pending'||r.status==='Snoozed')
  return <div className="mr-journal">
    <div className="mr-heading">
      <div><div className="mr-kicker">{new Date().toLocaleDateString('en-IN',{weekday:'long',month:'long',day:'numeric'})}</div>
      <h1>Hello, {patient.name.split(' ')[0]}.</h1></div>
      <Link to="/prescription" className="mr-quiet"><FileScan/> Scan prescription</Link>
    </div>
    <div className="mr-columns">
    <section className="mr-day">
      <div className="mr-split"><h2>Today’s medicines</h2><Link to="/reminders">Reminders <ArrowRight/></Link></div>
      <div className="mr-progress" aria-live="polite">
        <div>{reminders.map(r=><i key={r.id} className={r.status==='Taken'?'filled':''}/>)}</div>
        {done} of {reminders.length} taken
      </div>
      {reminders.map(r=>{
        const recorded=r.status==='Taken',waiting=r.status==='Pending'||r.status==='Snoozed'
        return <article key={r.id} className={'mr-event '+(r===next?'next':'')}>
          <time>{r.time.replace(/^0/,'')}</time>
          <span className={'mr-pin '+(recorded?'recorded':'')}>{recorded&&<Check/>}</span>
          <div><div className="mr-split"><h3>{r.medicationName} <span>{r.strength}</span></h3>
          <small>{recorded?'Taken '+(r.takenAt||''):r===next&&r.status==='Pending'?'Up next':r.status}</small></div>
          <p>{r.instructions}</p>
          <div className="mr-inline">
          {waiting&&<><button className="mr-action" onClick={()=>markReminderTaken(r.id)}><Check/>Mark taken</button>
          {r.status==='Pending'&&<button className="mr-quiet" onClick={()=>snoozeReminder(r.id,15)}><Clock3/>Snooze</button>}</>}
          <AudioSpeakerButton size="sm" label="Listen" textToRead={r.medicationName+' '+r.strength+'. '+r.time+'. '+r.instructions}/>
          </div></div>
        </article>
      })}
      {!reminders.length&&<p>No reminders have been added.</p>}
    </section>
    <div className="mr-rail">
      <Link to="/assistant" className="mr-ask"><AudioLines/><h2>Ask Medrag</h2>
       <p>Try a question about a medicine on your list.</p><span>Open assistant <ArrowRight/></span></Link>
      <section><div className="mr-split"><h3>Refills</h3><Link to="/refills">View stock <ChevronRight/></Link></div>
      {refills.map(x=><p key={x.id}>{x.name} · {x.remainingQuantity} left</p>)}
      {!refills.length&&<p>No low stock alerts.</p>}</section>
      <section><div className="mr-split"><h3>Caregiver</h3><Link to="/caregiver">Manage <ChevronRight/></Link></div>
      <p>{contact?contact.name+' · '+contact.relationship:'No contact selected'}</p>
      <Link className="mr-emergency" to="/emergency">Emergency contacts →</Link></section>
      <Link to="/verification" className="mr-quiet"><ScanLine/>Check a medicine label</Link>
    </div></div>
    <section className="mr-week"><div className="mr-split"><h2>Sample week</h2><Link to="/history">Full history <ArrowRight/></Link></div>
    <div>{weeklyAdherenceData.map(x=><div key={x.date}><strong>{x.taken}/{x.taken+x.pending+x.missed}</strong><progress value={x.taken} max={x.taken+x.pending+x.missed||1}/>{x.day.slice(0,3)}</div>)}</div></section>
  </div>
}
