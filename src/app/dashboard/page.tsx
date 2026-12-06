'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import PeriodicTablePuzzle from './PeriodicTablePuzzle';
type Profile = { full_name: string; matric_no: string; email: string; level:number; approval_status:string };
type Session = { id: string; title: string; course_code: string; course_id:string; level:number; starts_at: string; ends_at: string; is_open: boolean };
type Challenge = { challenge_id:string; session_id:string; course_code:string; session_title:string; started_at:string; expires_at:string; has_attempt:boolean; already_checked_in:boolean };
type RecordRow = { id: string; checked_in_at: string; session_id: string; attendance_sessions?: { title: string; course_code: string } | null };
export default function StudentDashboard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [challenges,setChallenges] = useState<Challenge[]>([]);
  const [keywordInputs,setKeywordInputs] = useState<Record<string,string>>({});
  const [courseSessions, setCourseSessions] = useState<Session[]>([]);
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [finalResult,setFinalResult]=useState<any|null>(null);
  const supabase = createClient();
  async function load(showLoading = true) {
    if (showLoading) setLoading(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { window.location.replace('/'); return; }
    const [{ data: p, error: profileError }, { data: s, error: sessionsError }, { data: allSessions }, { data: recordsData }, { data: finals }, { data: challengeData, error: challengeError }] = await Promise.all([
      supabase.from('profiles').select('full_name, matric_no, email,level,approval_status').eq('id', auth.user.id).maybeSingle(),
      supabase.from('attendance_sessions').select('id,title,course_code,course_id,level,starts_at,ends_at,is_open').eq('is_open', true).order('starts_at'),
      supabase.from('attendance_sessions').select('id,title,course_code,course_id,level,starts_at,ends_at,is_open').order('ends_at'),
      supabase.from('attendance_records').select('id, checked_in_at, session_id, attendance_sessions(title, course_code)').eq('student_id', auth.user.id).order('checked_in_at', { ascending: false }).limit(1000),
      supabase.from('final_attendance_results').select('attended,held,percentage,closure_id,semester_closures(academic_session,semester,closed_at)').eq('student_id',auth.user.id),
      supabase.rpc('student_active_attendance_challenges')
    ]);
    setProfile(p as Profile | null); setSessions((s ?? []) as Session[]); if (profileError || sessionsError || challengeError) setNotice('Could not load attendance: ' + (profileError?.message || sessionsError?.message || challengeError?.message)); setCourseSessions((allSessions ?? []) as Session[]); setRecords((recordsData ?? []) as unknown as RecordRow[]); setChallenges((challengeData ?? []) as Challenge[]); const finalRows = (finals ?? []) as unknown as any[]; setFinalResult(finalRows.length ? [...finalRows].sort((a,b)=>Date.parse(b.semester_closures?.closed_at??'')-Date.parse(a.semester_closures?.closed_at??''))[0] : null); setLoading(false);
  }
  useEffect(() => { void load(); const clock = window.setInterval(() => setNowMs(Date.now()), 1000); const refresh = window.setInterval(() => { if (document.visibilityState === 'visible') void load(false); }, 15000); const onFocus = () => { if (document.visibilityState === 'visible') void load(false); }; window.addEventListener('focus', onFocus); return () => { window.clearInterval(clock); window.clearInterval(refresh); window.removeEventListener('focus', onFocus); }; }, []);
  async function submitKeyword(challengeId:string) { const keyword=keywordInputs[challengeId]??''; if(!keyword.trim()){setNotice('Enter the keyword announced in class.');return;} setBusyId(challengeId);setNotice('Submitting keyword…'); try { const {data,error}=await supabase.rpc('student_submit_attendance_keyword',{p_challenge_id:challengeId,p_keyword:keyword}); if(error)throw error; setNotice(data?.message??'Attendance request processed.');setKeywordInputs(v=>({...v,[challengeId]:''}));await load(false); } catch(e) {setNotice(e instanceof Error?e.message:'Could not submit keyword.');} finally {setBusyId('');} }
    async function signOut() { await supabase.auth.signOut(); window.location.replace('/'); }
  if (loading) return <main className="dashboardShell"><div className="dashLoading">Loading your student portal…</div></main>;
  return <main className="dashboardShell">
    <header className="dashHeader"><a className="brand" href="/"><span className="brandMark">CHM</span><span className="brandWords"><strong>SMART ATTEND</strong><small>STUDENT DASHBOARD</small></span></a><button className="dashGhost" onClick={signOut}>Sign out ↗</button></header>
    <section className="dashContent"><div className="dashEyebrow">STUDENT PORTAL / OVERVIEW</div><h1 className="dashTitle">Good to see you{profile?.full_name ? ',' : ''}<br/><em>{profile?.full_name?.split(' ')[0] ?? 'student'}.</em></h1><p className="dashLead">Your CHM attendance, all in one place.</p>
      {!profile && <div className="dashNotice">Your student profile has not been created yet. Please contact the administrator.</div>}{profile&&<div className="dashNotice">{profile.level} Level · {profile.approval_status==='approved'?'Approved registration':'Registration pending approval'}</div>}
      {notice && <div className="dashNotice" role="status">{notice}</div>}
      <div className="statsGrid"><article className="statCard"><span>MATRIC NUMBER</span><strong>{profile?.matric_no ?? 'Not available'}</strong><small>{profile?.level} Level · Registered student ID</small></article><article className="statCard"><span>CLASSES ATTENDED</span><strong>{records.length}</strong><small>Recorded check-ins</small></article><article className="statCard"><span>FINAL ATTENDANCE</span><strong>{finalResult?String(finalResult.percentage)+'%':'Not released'}</strong><small>{finalResult?String(finalResult.attended)+' of '+String(finalResult.held)+' eligible sessions · '+finalResult.semester_closures?.academic_session+' '+finalResult.semester_closures?.semester:'Your final percentage appears after the Prime Admin closes the semester.'}</small></article></div>
      <section className="dashSection"><div className="sectionHeading"><div><span>COURSE BREAKDOWN</span><h2>Attendance by course code</h2></div></div><div className="emptyState">Course percentages are hidden during the semester. Your finalized overall percentage is shown above after closure.</div></section>
      <section className="dashSection"><div className="sectionHeading"><div><span>01 / LIVE KEYWORD CHALLENGES</span><h2>Available check-ins</h2></div><button className="dashGhost" onClick={() => void load()}>Refresh ↻</button></div>
{challenges.length===0?<div className="emptyState"><strong>No active keyword challenge</strong><p>Your level administrator will announce a keyword during class.</p></div>:<div className="sessionGrid">{challenges.map(c=>{const remaining=Math.max(0,Math.ceil((new Date(c.expires_at).getTime()-nowMs)/1000));return <article className="sessionCard" key={c.challenge_id}><div className="liveTag"><i/> CHALLENGE LIVE</div><h3>{c.course_code} · {c.session_title}</h3><p>Time remaining: {remaining}s</p>{c.already_checked_in?<div className="dashNotice">Attendance recorded ✓</div>:c.has_attempt?<div className="dashNotice">You have used all 3 attempts.</div>:<form onSubmit={e=>{e.preventDefault();void submitKeyword(c.challenge_id);}}><label>Class keyword<input value={keywordInputs[c.challenge_id]??""} onChange={e=>setKeywordInputs(v=>({...v,[c.challenge_id]:e.target.value}))} autoCapitalize="none" autoComplete="off" /></label><button className="dashPrimary" disabled={!!busyId||remaining===0}>{busyId===c.challenge_id?"Submitting…":"Submit keyword"}</button></form>}</article>;})}</div>}
</section><section className="dashSection"><div className="sectionHeading"><div><span>02 / YOUR RECORDS</span><h2>Recent attendance</h2></div></div>
        {records.length === 0 ? <div className="emptyState"><span>◌</span><strong>No attendance records yet</strong><p>Your successful check-ins will appear here.</p></div> : <div className="recordList">{records.map(row => <div className="recordRow" key={row.id}><span className="recordCheck">✓</span><div><strong>{row.attendance_sessions?.course_code ?? 'COURSE'} · {row.attendance_sessions?.title ?? 'CHM class session'}</strong><small>{new Date(row.checked_in_at).toLocaleString()}</small></div><span className="recordStatus">RECORDED</span></div>)}</div>}
      </section><PeriodicTablePuzzle /><div className="privacyNote">Attendance is verified by a live, time-limited classroom keyword challenge.</div>
    </section><footer className="dashFooter">CHM SMART ATTEND <span>© {new Date().getFullYear()}</span></footer>
  </main>;
}
