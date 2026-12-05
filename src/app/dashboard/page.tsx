'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
type Profile = { full_name: string; matric_no: string; email: string; level:number; approval_status:string };
type Session = { id: string; title: string; course_code: string; course_id:string; level:number; starts_at: string; ends_at: string; is_open: boolean; latitude:number|null; longitude:number|null; radius_m:number|null };
type RecordRow = { id: string; checked_in_at: string; session_id: string; attendance_sessions?: { title: string; course_code: string } | null };
export default function StudentDashboard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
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
    const [{ data: p, error: profileError }, { data: s, error: sessionsError }, { data: allSessions }, { data: recordsData }, { data: finals }] = await Promise.all([
      supabase.from('profiles').select('full_name, matric_no, email,level,approval_status').eq('id', auth.user.id).maybeSingle(),
      supabase.from('attendance_sessions').select('id,title,course_code,course_id,level,starts_at,ends_at,is_open,latitude,longitude,radius_m').eq('is_open', true).order('starts_at'),
      supabase.from('attendance_sessions').select('id,title,course_code,course_id,level,starts_at,ends_at,is_open,latitude,longitude,radius_m').order('ends_at'),
      supabase.from('attendance_records').select('id, checked_in_at, session_id, attendance_sessions(title, course_code)').eq('student_id', auth.user.id).order('checked_in_at', { ascending: false }).limit(1000),
      supabase.from('final_attendance_results').select('attended,held,percentage,closure_id,semester_closures(academic_session,semester,closed_at)').eq('student_id',auth.user.id)
    ]);
    setProfile(p as Profile | null); setSessions((s ?? []) as Session[]); if (profileError || sessionsError) setNotice('Could not load live sessions: ' + (profileError?.message || sessionsError?.message)); setCourseSessions((allSessions ?? []) as Session[]); setRecords((recordsData ?? []) as unknown as RecordRow[]); const finalRows = (finals ?? []) as unknown as any[]; setFinalResult(finalRows.length ? [...finalRows].sort((a,b)=>Date.parse(b.semester_closures?.closed_at??'')-Date.parse(a.semester_closures?.closed_at??''))[0] : null); setLoading(false);
  }
  useEffect(() => { void load(); const clock = window.setInterval(() => setNowMs(Date.now()), 1000); const refresh = window.setInterval(() => { if (document.visibilityState === 'visible') void load(false); }, 15000); const onFocus = () => { if (document.visibilityState === 'visible') void load(false); }; window.addEventListener('focus', onFocus); return () => { window.clearInterval(clock); window.clearInterval(refresh); window.removeEventListener('focus', onFocus); }; }, []);
  function distanceMetres(lat1:number,lon1:number,lat2:number,lon2:number){const rad=(v:number)=>v*Math.PI/180;const dLat=rad(lat2-lat1),dLon=rad(lon2-lon1);const a=Math.sin(dLat/2)**2+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2;return 6371000*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));}
  async function checkIn(sessionId: string) {
    setBusyId(sessionId);
    setNotice("Requesting your phone's location… This can take up to 35 seconds.");
    if (!navigator.geolocation) {
      setNotice('Your browser does not support GPS location.');
      setBusyId('');
      return;
    }

    type LocationFix = { latitude: number; longitude: number; accuracy: number; timestamp: number };
    const getBestLocation = (requiredAccuracyM: number) => new Promise<LocationFix>((resolve, reject) => {
      let bestFix: LocationFix | null = null;
      let validReadings = 0;
      let watchId: number | null = null;
      let finished = false;
      const finish = (error?: Error) => {
        if (finished) return;
        finished = true;
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        window.clearTimeout(timer);
        if (error) reject(error);
        else if (bestFix && bestFix.accuracy <= requiredAccuracyM) resolve(bestFix);
        else reject(new Error(bestFix
          ? `Your phone's GPS reading is ±${Math.round(bestFix.accuracy)} m. This session needs ±${requiredAccuracyM} m accuracy or better to verify the classroom zone. Turn on Precise location for Chrome and Google Location Accuracy, then retry near an open area.`
          : 'Your phone could not return a GPS reading. Turn on Location and retry.'));
      };
      const timer = window.setTimeout(() => finish(), 30000);
      watchId = navigator.geolocation.watchPosition(position => {
        const fix: LocationFix = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp
        };
        if (!Number.isFinite(fix.latitude) || !Number.isFinite(fix.longitude) ||
            !Number.isFinite(fix.accuracy) || fix.accuracy <= 0 ||
            Date.now() - fix.timestamp > 30000) return;
        validReadings += 1;
        if (!bestFix || fix.accuracy < bestFix.accuracy) bestFix = fix;
        setNotice(`Getting a stable GPS reading… best accuracy ±${Math.round(bestFix.accuracy)} m (${validReadings} readings).`);
        if (validReadings >= 4 && bestFix.accuracy <= requiredAccuracyM) finish();
      }, error => {
        const message = error.code === error.PERMISSION_DENIED
          ? 'Location permission is blocked. Allow location for this site in Chrome settings.'
          : error.code === error.TIMEOUT
            ? 'GPS is taking too long to respond.'
            : 'Your phone could not return a location fix. Check Location settings and retry.';
        finish(new Error(message));
      }, { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 });
    });

    try {
      const selectedSession = sessions.find(session => session.id === sessionId);
      const sessionRadiusM = Number(selectedSession?.radius_m ?? 100);
      const requiredAccuracyM = Math.max(10, Math.min(35, Math.round(sessionRadiusM * 0.4)));
      const bestFix = await getBestLocation(requiredAccuracyM);
      setNotice(`GPS reading received (±${Math.round(bestFix.accuracy)} m). Checking the classroom zone…`);
      const { error } = await supabase.rpc('student_check_in', {
        p_session_id: sessionId,
        p_latitude: bestFix.latitude,
        p_longitude: bestFix.longitude,
        p_accuracy_m: bestFix.accuracy
      });
      if (error) throw error;
      setNotice(`Attendance recorded successfully. Best GPS accuracy: ±${Math.round(bestFix.accuracy)} m.`);
      await load();
    } catch (e) {
      const message = e instanceof Error
        ? e.message
        : typeof e === 'object' && e !== null && 'message' in e && typeof (e as { message?: unknown }).message === 'string'
          ? (e as { message: string }).message
          : 'The check-in request could not be completed. Please retry.';
      setNotice(message);
    } finally {
      setBusyId('');
    }
  }
    async function signOut() { await supabase.auth.signOut(); window.location.replace('/'); }
  if (loading) return <main className="dashboardShell"><div className="dashLoading">Loading your student portal…</div></main>;
  return <main className="dashboardShell">
    <header className="dashHeader"><a className="brand" href="/"><span className="brandMark">CHM</span><span className="brandWords"><strong>SMART ATTEND</strong><small>STUDENT DASHBOARD</small></span></a><button className="dashGhost" onClick={signOut}>Sign out ↗</button></header>
    <section className="dashContent"><div className="dashEyebrow">STUDENT PORTAL / OVERVIEW</div><h1 className="dashTitle">Good to see you{profile?.full_name ? ',' : ''}<br/><em>{profile?.full_name?.split(' ')[0] ?? 'student'}.</em></h1><p className="dashLead">Your CHM attendance, all in one place.</p>
      {!profile && <div className="dashNotice">Your student profile has not been created yet. Please contact the administrator.</div>}{profile&&<div className="dashNotice">{profile.level} Level · {profile.approval_status==='approved'?'Approved registration':'Registration pending approval'}</div>}
      {notice && <div className="dashNotice" role="status">{notice}</div>}
      <div className="statsGrid"><article className="statCard"><span>MATRIC NUMBER</span><strong>{profile?.matric_no ?? 'Not available'}</strong><small>{profile?.level} Level · Registered student ID</small></article><article className="statCard"><span>CLASSES ATTENDED</span><strong>{records.length}</strong><small>Recorded check-ins</small></article><article className="statCard"><span>FINAL ATTENDANCE</span><strong>{finalResult?String(finalResult.percentage)+'%':'Not released'}</strong><small>{finalResult?String(finalResult.attended)+' of '+String(finalResult.held)+' eligible sessions · '+finalResult.semester_closures?.academic_session+' '+finalResult.semester_closures?.semester:'Your final percentage appears after the Prime Admin closes the semester.'}</small></article></div>
      <section className="dashSection"><div className="sectionHeading"><div><span>COURSE BREAKDOWN</span><h2>Attendance by course code</h2></div></div><div className="emptyState">Course percentages are hidden during the semester. Your finalized overall percentage is shown above after closure.</div></section>\n      <section className="dashSection"><div className="sectionHeading"><div><span>01 / LIVE SESSIONS</span><h2>Available check-ins</h2></div><button className="dashGhost" onClick={() => void load()}>Refresh ↻</button></div>
        {sessions.length === 0 ? <div className="emptyState"><span>◎</span><strong>No open attendance sessions</strong><p>When your level administrator opens a session, it will appear here.</p></div> : <div className="sessionGrid">{sessions.filter(s=>s.level===profile?.level).map(s => { const alreadyCheckedIn = records.some(row => row.session_id === s.id); const notStarted = nowMs < new Date(s.starts_at).getTime(); return <article className="sessionCard" key={s.id}><div className="liveTag"><i/> SESSION OPEN</div><h3>{s.course_code} · {s.title}</h3><p>{new Date(s.starts_at).toLocaleString()} – {new Date(s.ends_at).toLocaleTimeString()}</p><button className="dashPrimary" disabled={!!busyId || !profile || alreadyCheckedIn || notStarted} onClick={() => void checkIn(s.id)}>{alreadyCheckedIn ? 'Already checked in ✓' : busyId === s.id ? 'Checking location…' : notStarted ? `Opens at ${new Date(s.starts_at).toLocaleString()}` : 'Check in with GPS ↗'}</button></article>; })}</div>}
      </section>
      <section className="dashSection"><div className="sectionHeading"><div><span>02 / YOUR RECORDS</span><h2>Recent attendance</h2></div></div>
        {records.length === 0 ? <div className="emptyState"><span>◌</span><strong>No attendance records yet</strong><p>Your successful check-ins will appear here.</p></div> : <div className="recordList">{records.map(row => <div className="recordRow" key={row.id}><span className="recordCheck">✓</span><div><strong>{row.attendance_sessions?.course_code ?? 'COURSE'} · {row.attendance_sessions?.title ?? 'CHM class session'}</strong><small>{new Date(row.checked_in_at).toLocaleString()}</small></div><span className="recordStatus">RECORDED</span></div>)}</div>}
      </section><div className="privacyNote">GPS check-ins are validated against the department's configured class location and radius. Keep location services enabled during attendance.</div>
    </section><footer className="dashFooter">CHM SMART ATTEND <span>© {new Date().getFullYear()}</span></footer>
  </main>;
}
