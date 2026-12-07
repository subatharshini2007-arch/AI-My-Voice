import { useEffect, useMemo, useRef, useState } from 'react';

const starterMessages = [
  'Thank you for sharing that. I understand the next steps.',
  'Could you please explain that point once more?',
  'I agree with this approach. Let us move forward.',
];
const navItems = [
  { id: 'overview', label: 'Overview', icon: '⌂' },
  { id: 'studio', label: 'Message studio', icon: '✳' },
  { id: 'voice', label: 'Voice profile', icon: '≋' },
  { id: 'presence', label: 'Visual presence', icon: '◉' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

function App() {
  const [page, setPage] = useState('overview');
  const [message, setMessage] = useState('');
  const [avatar, setAvatar] = useState('');
  const [voice, setVoice] = useState('');
  const [rate, setRate] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [status, setStatus] = useState('Your studio is ready');
  const [history, setHistory] = useState([]);
  const [saved, setSaved] = useState(starterMessages);
  const [darkMode, setDarkMode] = useState(true);
  const [autoStop, setAutoStop] = useState(true);
  const [voices, setVoices] = useState([]);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!('speechSynthesis' in window)) {
      setStatus('Speech preview is not supported in this browser.');
      return;
    }
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);
      setVoice((current) => current || available[0]?.name || '');
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  const selectedVoice = useMemo(() => voices.find((item) => item.name === voice), [voices, voice]);

  const speak = (textValue) => {
    const text = (textValue || message).trim();
    if (!text) {
      setStatus('Write a message before previewing it.');
      return;
    }
    if (!('speechSynthesis' in window)) {
      setStatus('Your browser does not support speech playback.');
      return;
    }
    if (autoStop) window.speechSynthesis.cancel();
    else if (window.speechSynthesis.speaking) {
      setStatus('Stop the current preview before starting another.');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.rate = Number(rate);
    utterance.onstart = () => { setSpeaking(true); setStatus('Speaking your message…'); };
    utterance.onend = () => { setSpeaking(false); setStatus('Finished. You are in control.'); };
    utterance.onerror = () => { setSpeaking(false); setStatus('Speech playback could not start. Try again.'); };
    window.speechSynthesis.speak(utterance);
    setHistory((items) => [{ text, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }, ...items].slice(0, 8));
  };

  const stopSpeech = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
    setStatus('Playback stopped.');
  };

  const choosePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatus('Please select an image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setStatus('Choose an image smaller than 5 MB.');
      return;
    }
    if (avatar) URL.revokeObjectURL(avatar);
    setAvatar(URL.createObjectURL(file));
    setStatus('Photo preview updated on this device.');
  };

  const addSavedMessage = () => {
    const clean = message.trim();
    if (!clean) return setStatus('Write a message before saving it.');
    if (saved.includes(clean)) return setStatus('That message is already saved.');
    setSaved((items) => [clean, ...items].slice(0, 12));
    setStatus('Message saved to this page session.');
  };

  const pageTitle = navItems.find((item) => item.id === page)?.label || 'Overview';

  return (
    <div className={darkMode ? 'app-shell' : 'app-shell light-theme'}>
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setPage('overview'); }}>
          <span className="brand-mark"><span className="brand-orbit" /></span>
          <span className="brand-copy">AI MY VOICE<small>PERSONAL MEETING AI</small></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button key={item.id} className={page === item.id ? 'nav-item active' : 'nav-item'} onClick={() => setPage(item.id)}>
              <span className="nav-icon">{item.icon}</span><span>{item.label}</span>{item.id === 'studio' && <span className="nav-live" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-promo"><div className="promo-glyph">✧</div><strong>Your voice, your rules.</strong><p>Every message is reviewed and triggered by you. Your assistant never speaks on its own.</p><span className="controlled-tag"><i /> CONTROLLED MODE</span></div>
          <div className="profile-row"><div className="profile-avatar">{avatar ? <img src={avatar} alt="" /> : 'Y'}</div><div><strong>My workspace</strong><small>Personal account</small></div><span className="more">•••</span></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{pageTitle}</strong></div>
          <div className="top-actions"><span className="secure"><i /> LOCAL PREVIEW</span><button className="top-avatar" onClick={() => setPage('settings')} aria-label="Open settings">{avatar ? <img src={avatar} alt="" /> : 'Y'}</button></div>
        </header>

        <div className="content">
          {page === 'overview' && (
            <>
              <section className="hero-panel">
                <div className="hero-copy"><div className="eyebrow"><span>✦</span> THE FUTURE OF MEETING PRESENCE</div><h1>Be present.<br /><em>In your own way.</em></h1><p>Your AI meeting companion helps you prepare what to say, hear it aloud, and build a confident digital presence — while you stay in control.</p><div className="hero-actions"><button className="primary-button" onClick={() => setPage('studio')}>Open message studio <span>↗</span></button><button className="ghost-button" onClick={() => setPage('voice')}>Set up my profile</button></div></div>
                <div className="hero-visual"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="core-glow"><div className="core-symbol">✳</div></div><div className="float-chip chip-top"><span className="chip-dot" /> READY TO ASSIST</div><div className="float-chip chip-bottom">VOICE INTERFACE <b>01</b></div><div className="visual-lines" /></div>
                <div className="hero-grid" />
              </section>
              <div className="section-heading"><div><div className="eyebrow">YOUR WORKSPACE</div><h2>Everything in one place</h2></div><span className="section-note">A LITTLE MORE YOU, EVERY MEETING.</span></div>
              <div className="overview-grid">
                <button className="feature-card feature-purple" onClick={() => setPage('studio')}><span className="feature-icon">✳</span><span className="feature-kicker">01 / COMMUNICATE</span><strong>Message studio</strong><p>Write your thoughts and preview them with a voice from your device.</p><span className="feature-link">Start composing ↗</span><span className="feature-watermark">A</span></button>
                <button className="feature-card feature-blue" onClick={() => setPage('voice')}><span className="feature-icon">≋</span><span className="feature-kicker">02 / SOUND</span><strong>Voice profile</strong><p>Choose your preferred browser voice and tune the speaking pace.</p><span className="feature-link">Explore voice settings ↗</span><span className="feature-watermark">V</span></button>
                <button className="feature-card feature-pink" onClick={() => setPage('presence')}><span className="feature-icon">◉</span><span className="feature-kicker">03 / PRESENCE</span><strong>Visual profile</strong><p>Add a profile image and preview your personal meeting identity.</p><span className="feature-link">Set up your presence ↗</span><span className="feature-watermark">P</span></button>
              </div>
              <div className="bottom-grid">
                <section className="card recent-card"><div className="card-topline"><div><div className="eyebrow">YOUR ACTIVITY</div><h2>Recent messages</h2></div><button className="inline-link" onClick={() => setPage('studio')}>Open studio ↗</button></div>{history.length ? history.slice(0, 3).map((item, index) => <div className="recent-row" key={index}><span className="recent-symbol">↗</span><p>{item.text}</p><small>{item.time}</small></div>) : <div className="empty-state"><span>◷</span><p>Your message activity will appear here after your first speech preview.</p></div>}</section>
                <section className="card status-card"><div className="eyebrow">SYSTEM STATUS</div><h2>Your assistant is ready</h2><div className="status-visual"><span className="status-wave" /><span className="status-wave" /><span className="status-wave" /><span className="status-wave" /><span className="status-wave" /><span className="status-wave" /><span className="status-wave" /></div><div className="status-detail"><i /> Browser speech engine available <b>LOCAL</b></div><p>Speech plays on this device only. Meeting connection and voice cloning are not enabled yet.</p></section>
              </div>
            </>
          )}

          {page === 'studio' && (
            <>
              <section className="page-intro"><div className="eyebrow">01 / COMMUNICATION SPACE</div><h1>Message <em>studio.</em></h1><p>Find the words. Hear how they sound. Send nothing without your say-so.</p></section>
              <div className="studio-layout">
                <section className="card compose-card">
                  <div className="card-topline"><div><div className="step-label">COMPOSE YOUR RESPONSE</div><h2>What would you like to say?</h2></div><span className="counter">{message.length} / 1000</span></div>
                  <textarea value={message} onChange={(event) => setMessage(event.target.value.slice(0, 1000))} placeholder={'Type your meeting response here…\n\nExample: Thanks for explaining that. I have one question about the timeline.'} />
                  <div className="compose-tools"><button className="inline-link" onClick={() => setMessage(starterMessages[0])}>↳ Insert a sample</button><button className="inline-link" onClick={addSavedMessage}>＋ Save message</button></div>
                  <div className="subtle-divider" />
                  <div className="speech-settings"><div><div className="step-label">SPEECH OUTPUT</div><h3>Choose your sound</h3><p>These are voices installed in your browser or operating system.</p></div><label className="field-label" htmlFor="voice-select">VOICE</label><select id="voice-select" value={voice} onChange={(event) => setVoice(event.target.value)}>{voices.length === 0 && <option value="">Default browser voice</option>}{voices.map((item) => <option key={item.name} value={item.name}>{item.name} · {item.lang}</option>)}</select><div className="rate-row"><label htmlFor="rate">Speaking pace</label><div className="rate-control"><input id="rate" type="range" min="0.7" max="1.3" step="0.1" value={rate} onChange={(event) => setRate(event.target.value)} /><span>{Number(rate).toFixed(1)}×</span></div></div></div>
                  <div className="actions-row"><button className="secondary-button" onClick={stopSpeech} disabled={!speaking}>Stop preview</button><button className="primary-button" onClick={() => speak()} disabled={!message.trim() || speaking}>▶ &nbsp;{speaking ? 'Speaking now…' : 'Preview my message'}</button></div>
                  <div className="status-line"><span className={speaking ? 'status-dot active-dot' : 'status-dot'} />{status}</div>
                </section>
                <aside className="studio-side">
                  <section className="card tip-card"><div className="tip-icon">✧</div><div className="step-label">A QUICK REMINDER</div><h3>You are always the pilot.</h3><p>Your assistant only speaks when you press preview. It will never generate or send a response by itself.</p></section>
                  <section className="card saved-card"><div className="card-topline"><div><div className="step-label">YOUR LIBRARY</div><h3>Saved messages</h3></div><span className="counter">{saved.length}</span></div>{saved.length ? saved.map((item, index) => <div className="saved-row" key={index}><button onClick={() => setMessage(item)} title="Load message">{item}</button><button className="mini-play" onClick={() => speak(item)} aria-label="Preview saved message">▶</button></div>) : <p className="muted-copy">Saved messages will appear here.</p>}</section>
                  <section className="card history-card"><div className="step-label">RECENT PREVIEWS</div><h3>Session history</h3>{history.length ? history.slice(0, 4).map((item, index) => <div className="history-row" key={index}><span>◷</span><div><p>{item.text}</p><small>{item.time}</small></div></div>) : <p className="muted-copy">Your recent previews will appear here.</p>}</section>
                </aside>
              </div>
            </>
          )}

          {page === 'voice' && (
            <>
              <section className="page-intro"><div className="eyebrow">02 / SOUND IDENTITY</div><h1>Your voice, <em>your choice.</em></h1><p>Set the voice and speaking pace used by your local speech preview.</p></section>
              <div className="profile-layout"><section className="card profile-settings"><div className="profile-icon-large">≋</div><div className="step-label">DEVICE VOICE SETTINGS</div><h2>Choose a voice for previews</h2><p className="muted-copy">This list comes from your browser and operating system. These are not cloned or custom-trained voices.</p><label className="field-label" htmlFor="profile-voice">AVAILABLE VOICES</label><select id="profile-voice" value={voice} onChange={(event) => setVoice(event.target.value)}>{voices.length === 0 && <option value="">Default browser voice</option>}{voices.map((item) => <option key={item.name} value={item.name}>{item.name} · {item.lang}</option>)}</select><div className="rate-row profile-rate"><label htmlFor="profile-rate">Speaking pace</label><div className="rate-control"><input id="profile-rate" type="range" min="0.7" max="1.3" step="0.1" value={rate} onChange={(event) => setRate(event.target.value)} /><span>{Number(rate).toFixed(1)}×</span></div></div><button className="primary-button profile-test" onClick={() => speak('Hello. This is a preview of the voice selected for my meeting messages.')}>▶ &nbsp; Test selected voice</button><div className="status-line"><span className="status-dot" />{voices.length} voices detected on this device</div></section><section className="card roadmap-card"><div className="eyebrow">COMING IN A FUTURE MILESTONE</div><h2>Build a voice that sounds like you.</h2><p>Consent-based voice sample upload and open-source voice model evaluation will be explored in a later phase.</p><div className="roadmap-item"><span>01</span><div><strong>Voice sample setup</strong><small>Record or upload your own voice with consent.</small></div><b>PLANNED</b></div><div className="roadmap-item"><span>02</span><div><strong>Local / open-source model</strong><small>Evaluate options that can run within available hardware.</small></div><b>PLANNED</b></div><div className="roadmap-item"><span>03</span><div><strong>Voice output integration</strong><small>Test safe, clear, user-triggered speech output.</small></div><b>PLANNED</b></div></section></div>
            </>
          )}

          {page === 'presence' && (
            <>
              <section className="page-intro"><div className="eyebrow">03 / VISUAL IDENTITY</div><h1>Your digital <em>presence.</em></h1><p>Set up a simple profile preview for the meeting companion.</p></section>
              <div className="presence-layout"><section className="card presence-editor"><div className="step-label">PROFILE IMAGE</div><h2>Make this space yours</h2><p className="muted-copy">Choose a clear photo of yourself. It stays as a local preview in this browser session.</p><div className="photo-drop"><button className="large-avatar" onClick={() => fileRef.current?.click()}>{avatar ? <img src={avatar} alt="Your profile preview" /> : <span>＋</span>}</button><div><strong>{avatar ? 'Profile photo added' : 'No photo added yet'}</strong><p>JPG, PNG or WEBP · up to 5 MB</p><button className="upload-button" onClick={() => fileRef.current?.click()}>{avatar ? 'Change photo' : 'Upload a photo'}</button>{avatar && <button className="remove-link" onClick={() => { URL.revokeObjectURL(avatar); setAvatar(''); }}>Remove photo</button>}</div></div><input ref={fileRef} className="hidden-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={choosePhoto} /></section><section className="card meeting-preview"><div className="step-label">PROFILE PREVIEW</div><div className="preview-stage"><div className="preview-ring" />{avatar ? <img className="preview-person" src={avatar} alt="Your profile" /> : <div className="preview-person preview-placeholder">YOU</div>}<div className="preview-caption"><i /> AI MY VOICE PROFILE</div></div><h3>Your meeting identity</h3><p className="muted-copy">This is only a visual profile preview. It is not a live avatar and does not connect to a meeting camera.</p></section></div>
            </>
          )}

          {page === 'settings' && (
            <>
              <section className="page-intro"><div className="eyebrow">04 / PREFERENCES & PRIVACY</div><h1>Make it <em>yours.</em></h1><p>Manage how this prototype behaves on your device.</p></section>
              <div className="settings-layout"><section className="card settings-card"><div className="step-label">APPEARANCE</div><div className="setting-row"><div><strong>Dark interface</strong><p>Use the futuristic dark workspace theme.</p></div><button className={darkMode ? 'toggle on' : 'toggle'} onClick={() => setDarkMode(!darkMode)} aria-pressed={darkMode}><span /></button></div><div className="subtle-divider" /><div className="step-label">PLAYBACK</div><div className="setting-row"><div><strong>Stop previous speech before playing</strong><p>Prevents overlapping speech previews.</p></div><button className={autoStop ? 'toggle on' : 'toggle'} onClick={() => setAutoStop(!autoStop)} aria-pressed={autoStop}><span /></button></div><div className="subtle-divider" /><div className="step-label">SESSION DATA</div><div className="setting-row"><div><strong>Clear recent message history</strong><p>Remove previews from this page session.</p></div><button className="secondary-button" onClick={() => { setHistory([]); setStatus('Recent message history cleared.'); }}>Clear history</button></div></section><section className="card privacy-card"><div className="privacy-shield">◇</div><div className="eyebrow">PRIVACY BY DESIGN</div><h2>Your data stays in this session.</h2><p>This prototype does not upload your photo or message text to a backend. Speech uses the browser's built-in speech engine. Refreshing the page clears the photo and in-memory history.</p><div className="privacy-check"><i /> No account connection</div><div className="privacy-check"><i /> No external voice API</div><div className="privacy-check"><i /> No automatic meeting participation</div></section></div>
            </>
          )}
          <footer className="footer"><span>AI MY VOICE <b>·</b> EARLY ACCESS BUILD</span><span>Designed for thoughtful participation.</span></footer>
        </div>
      </main>
    </div>
  );
}

export default App;