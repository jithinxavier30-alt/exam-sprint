export default function Sync({ cloud: c }) {
  return <section className="mt-8"><h2 className="text-2xl font-bold">Sync</h2>
    {!c.on ? <p className="mt-2 max-w-prose text-soft">Progress is saved only in this browser. Google sign-in will work after the app is hosted and connected to Firebase.</p>
      : c.user ? <><p className="mt-2">Signed in as {c.user.email}. Changes sync by themselves.</p><div className="mt-3 flex flex-wrap gap-3"><button className="btn" onClick={c.sync}>Sync now</button><button className="btn2" onClick={c.leave}>Sign out</button></div></>
      : <><p className="mt-2">Sign in to keep the same progress on phone and computer.</p><button className="btn mt-3" onClick={c.signIn}>Sign in with Google</button></>}
    {c.msg && <p role="status" className="mt-3">{c.msg}</p>}</section>;
}
