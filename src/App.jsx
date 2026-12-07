import { useEffect, useRef, useState } from 'react';

const starterText = 'Hi everyone. I’m here and following along. I’ll share my thoughts in the chat and use my voice assistant when I need to respond.';

function App() {
  const [message, setMessage] = useState('');
  const [avatar, setAvatar] = useState('');
  const [voice, setVoice] = useState('');
  const [rate, setRate] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [status, setStatus] = useState('Ready when you are');
  const [history, setHistory] = useState([]);
  const fileRef = useRef(null);
  const voices = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [];

  useEffect(() => {
    if (!('speechSynthesis' in window)) { setStatus('Speech preview is not supported in this browser.'); return; }
    const updateVoices = () => setVoice((current) => current || window.speechSynthesis.getVoices()[0]?.name || '');
    updateVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', updateVoices);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', updateVoices);
  }, []);

  const speak = () => {
    const text = message.trim();
    if (!text) { setStatus('Type a message first.'); return; }
    if (!('speechSynthesis' in window)) { setStatus('Your browser does not support speech playback.'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const selected = window.speechSynthesis.getVoices().find((item) => item.name === voice);
    if (selected) utterance.voice = selected;
    utterance.rate = Number(rate);
    utterance.onstart = () => { setSpeaking(true); setStatus('Speaking your message…'); };
    utterance.onend = () => { setSpeaking(false); setStatus('Message finished. You’re in control.'); };
    utterance.onerror = () => { setSpeaking(false); setStatus('Could not play this message. Try again.'); };
    window.speechSynthesis.speak(utterance);
    setHistory((items) => [{ text, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }, ...items].slice(0, 4));
  };
  const stop = () => { window.speechSynthesis?.cancel(); setSpeaking(false); setStatus('Playback stopped.'); };
  const uploadAvatar = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setStatus('Please choose an image file.'); return; }
    if (avatar) URL.revokeObjectURL(avatar);
    setAvatar(URL.createObjectURL(file));
    setStatus('Photo added. It is only previewed in this browser.');
  };

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#"><span className="brand-mark"><span /></span><span>AI My Voice</span></a>
        <div className="workspace-label">WORKSPACE</div>
        <button className="nav-item active"><span className="nav-icon">▦</span> Meeting studio</button>
        <button className="nav-item" onClick={() => setStatus('Your profile settings are coming soon.')}><span className="nav-icon">◉</span> My voice profile <span className="soon">SOON</span></button>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon">✦</div><strong>Your voice. Your choice.</strong><p>You decide exactly what gets spoken. Nothing is sent automatically.</p></div>
          <div className="profile-row"><div className="profile-avatar">M</div><div><strong>My workspace</strong><small>Personal account</small></div><span className="more">•••</span></div>
        </div>
      </aside>
      <section className="main-panel">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>Meeting studio</strong></div><div className="top-actions"><span className="secure"><i /> Private session</span><button className="icon-button" aria-label="Notifications">♧</button></div></header>
        <div className="content">
          <section className="welcome"><div><div className="eyebrow"><span className="sparkle">✦</span> YOUR MEETING COMPANION</div><h1>Show up, <em>your way.</em></h1><p className="subtitle">Type what you want to say. Preview it in speech. You stay in control of every word.</p></div><div className="live-pill"><span /> CONTROLLED MODE ON</div></section>
          <div className="notice"><span className="notice-icon">ⓘ</span><p><strong>You're in control.</strong> This starter version plays speech on your device only. It does not join a meeting or transmit audio to Google Meet yet.</p></div>
          <div className="studio-grid">
            <section className="card compose-card">
              <div className="card-heading"><div><div className="step-label">01 <span>·</span> COMPOSE</div><h2>What would you like to say?</h2></div><span className="keyboard-hint">MESSAGE</span></div>
              <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder={'Write your message here…\n\nFor example: Thanks for explaining that. I have one question about the timeline.'} maxLength={1000} />
              <div className="textarea-footer"><button className="text-button" onClick={() => setMessage(starterText)}>↳ Use a sample message</button><span>{message.length}/1000</span></div>
              <div className="divider" />
              <div className="voice-settings">
                <div className="settings-title"><span className="sound-icon">≋</span><div><strong>Speech preview</strong><small>Choose a voice available on this device</small></div></div>
                <label className="field-label" htmlFor="voice-select">VOICE</label>
                <select id="voice-select" value={voice} onChange={(event) => setVoice(event.target.value)}>
                  {voices.length === 0 && <option value="">Default browser voice</option>}
                  {voices.map((item) => <option key={item.name} value={item.name}>{item.name} ({item.lang})</option>)}
                </select>
                <div className="rate-row"><label htmlFor="rate">Speaking speed</label><div className="rate-control"><input id="rate" type="range" min="0.7" max="1.3" step="0.1" value={rate} onChange={(event) => setRate(event.target.value)} /><span>{Number(rate).toFixed(1)}×</span></div></div>
              </div>
              <div className="actions-row"><button className="secondary-button" onClick={stop} disabled={!speaking}>Stop</button><button className="primary-button" onClick={speak} disabled={!message.trim() || speaking}><span>▶</span> {speaking ? 'Speaking…' : 'Preview speech'}</button></div>
              <div className="status-line"><span className={speaking ? 'status-dot active-dot' : 'status-dot'} />{status}</div>
            </section>
            <div className="right-column">
              <section className="card avatar-card">
                <div className="step-label">02 <span>·</span> YOUR PRESENCE</div><h2>Your visual profile</h2><p className="card-description">Add a photo to preview how your meeting profile could look.</p>
                <button className="avatar-preview" onClick={() => fileRef.current?.click()} aria-label="Upload a profile photo">
                  {avatar ? <img src={avatar} alt="Your uploaded profile" /> : <div className="avatar-placeholder"><span>＋</span><small>ADD PHOTO</small></div>}
                  <span className="edit-badge">↗</span>
                </button>
                <input ref={fileRef} className="hidden-input" type="file" accept="image/*" onChange={uploadAvatar} />
                <button className="upload-button" onClick={() => fileRef.current?.click()}>{avatar ? 'Change photo' : '＋ Upload your photo'}</button>
                <div className="privacy-note"><span>♧</span> Stored only in this page session</div>
              </section>
              <section className="card history-card">
                <div className="history-heading"><div><div className="step-label">RECENT</div><h2>Message history</h2></div><span className="history-count">{history.length}</span></div>
                {history.length === 0 ? <div className="empty-history"><span>◷</span><p>Your played messages will appear here.</p></div> : <div className="history-list">{history.map((item, index) => <div className="history-item" key={index}><span className="history-play">▶</span><div><p>{item.text}</p><small>{item.time}</small></div></div>)}</div>}
              </section>
            </div>
          </div>
          <footer className="footer"><span>AI MY VOICE <span className="footer-dot">·</span> EARLY ACCESS</span><span>Built for thoughtful participation.</span></footer>
        </div>
      </section>
    </main>
  );
}
export default App;