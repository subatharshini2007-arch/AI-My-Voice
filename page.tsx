"use client";

import { useEffect, useRef, useState } from "react";
import {
  AudioLines, Bot, Check, ChevronRight, CircleHelp, FileText, ImagePlus,
  LayoutDashboard, Mic, Pause, Play, Radio, Settings, ShieldCheck,
  Square, Upload, UserRound, WandSparkles, X, Download, Trash2
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type SavedMessage = { id: number; text: string; approved: boolean; created_at: string };

const VOICE_RECORDING_DB = "ai-meeting-twin-voice";

function openVoiceRecordingDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(VOICE_RECORDING_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("recordings")) {
        db.createObjectStore("recordings");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open browser storage."));
  });
}

async function saveBrowserRecording(blob: Blob): Promise<void> {
  const db = await openVoiceRecordingDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction("recordings", "readwrite");
    transaction.objectStore("recordings").put(blob, "my-voice");
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not save recording."));
    transaction.onabort = () => reject(transaction.error || new Error("Recording save was cancelled."));
  });
  db.close();
}

async function loadBrowserRecording(): Promise<Blob | null> {
  const db = await openVoiceRecordingDb();
  const result = await new Promise<Blob | undefined>((resolve, reject) => {
    const transaction = db.transaction("recordings", "readonly");
    const request = transaction.objectStore("recordings").get("my-voice");
    request.onsuccess = () => resolve(request.result as Blob | undefined);
    request.onerror = () => reject(request.error || new Error("Could not load recording."));
  });
  db.close();
  return result || null;
}

async function deleteBrowserRecording(): Promise<void> {
  const db = await openVoiceRecordingDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction("recordings", "readwrite");
    transaction.objectStore("recordings").delete("my-voice");
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not delete recording."));
  });
  db.close();
}

export default function Home() {
  const [active, setActive] = useState("Dashboard");
  const [message, setMessage] = useState("");
  const [photo, setPhoto] = useState("");
  const [voice, setVoice] = useState("default");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [sampleText, setSampleText] = useState("Hello everyone. Thanks for joining the meeting. I am ready to share my update.");
  const [voiceSettingsSaved, setVoiceSettingsSaved] = useState(false);
  const [saved, setSaved] = useState<SavedMessage[]>([]);
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">("checking");
  const [notice, setNotice] = useState("Welcome! Your AI Twin is in manual-control mode.");
  const [approved, setApproved] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<BlobPart[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingUrlRef = useRef<string>("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedVoiceUrl, setRecordedVoiceUrl] = useState("");
  const [recordedVoiceType, setRecordedVoiceType] = useState("audio/webm");

  const setRecordingPreview = (blob: Blob | null) => {
    if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    recordingUrlRef.current = "";
    if (!blob) {
      setRecordedVoiceUrl("");
      return;
    }
    const url = URL.createObjectURL(blob);
    recordingUrlRef.current = url;
    setRecordedVoiceUrl(url);
    setRecordedVoiceType(blob.type || "audio/webm");
  };

  useEffect(() => {
    fetch(`${API}/api/health`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then(() => setApiStatus("online"))
      .catch(() => setApiStatus("offline"));
    fetch(`${API}/api/messages`)
      .then((r) => r.ok ? r.json() : [])
      .then((data) => setSaved(data))
      .catch(() => {});
    fetch(`${API}/api/settings/voice`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (!data) return;
        setVoice(data.voice_name || "default");
        setRate(Number(data.rate) || 1);
        setPitch(Number(data.pitch) || 1);
        setVoiceSettingsSaved(true);
      })
      .catch(() => {});
    let cancelled = false;
    loadBrowserRecording()
      .then((blob) => { if (!cancelled && blob) setRecordingPreview(blob); })
      .catch(() => { if (!cancelled) showNotice("Browser recording storage is unavailable. You can still record and download a sample during this session."); });
    const loadVoices = () => setVoices(window.speechSynthesis?.getVoices() || []);
    loadVoices();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      cancelled = true;
      window.speechSynthesis?.cancel();
      if (recordingTimerRef.current !== null) window.clearInterval(recordingTimerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    };
  }, []);

  const showNotice = (text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(""), 4500);
  };

  const stopVoiceRecording = () => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    const recorder = recorderRef.current;
    if (recorder && recorder.state === "recording") {
      recorder.stop();
    }
    setIsRecording(false);
  };

  const startVoiceRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      showNotice("Audio recording is not supported in this browser. Try the latest Chrome or Edge.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      recordingChunksRef.current = [];
      const supportedTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
      const mimeType = supportedTypes.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) recordingChunksRef.current.push(event.data);
      };
      recorder.onerror = () => showNotice("The browser reported a recording error. Please try again.");
      recorder.onstop = () => {
        const blob = new Blob(recordingChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        recordingChunksRef.current = [];
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (blob.size === 0) {
          showNotice("No audio was captured. Check your microphone and try again.");
          return;
        }
        setRecordingPreview(blob);
        saveBrowserRecording(blob)
          .then(() => showNotice("Your voice sample is saved in this browser only."))
          .catch(() => showNotice("Recording captured for this session, but browser storage could not save it. Download a copy to keep it."));
      };
      recorder.start();
      setRecordingSeconds(0);
      setIsRecording(true);
      showNotice("Recording started. Speak naturally; press Stop when you're finished.");
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((seconds) => {
          const next = seconds + 1;
          if (next >= 60) window.setTimeout(stopVoiceRecording, 0);
          return Math.min(next, 60);
        });
      }, 1000);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Microphone permission was not granted.";
      showNotice(message.toLowerCase().includes("permission") || message.toLowerCase().includes("denied")
        ? "Microphone permission was denied. Allow microphone access in your browser site settings and try again."
        : `Could not start recording: ${message}`);
    }
  };

  const removeVoiceRecording = async () => {
    stopVoiceRecording();
    try {
      await deleteBrowserRecording();
    } catch {
      // The browser preview is still removed from this page even if storage deletion fails.
    }
    setRecordingPreview(null);
    setRecordingSeconds(0);
    showNotice("Your saved voice sample was removed from this browser.");
  };

  const recordingExtension = recordedVoiceType.includes("mp4") ? "m4a" : "webm";

  const uploadPhoto = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { showNotice("Please choose an image file."); return; }
    if (file.size > 5 * 1024 * 1024) { showNotice("Image must be smaller than 5 MB."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(String(reader.result));
      showNotice("Photo loaded locally for this browser session.");
    };
    reader.readAsDataURL(file);
  };

  const generatePreview = () => {
    if (!message.trim()) { showNotice("Write a message before generating a preview."); return; }
    setApproved(false);
    showNotice("Preview prepared. Review the text, then approve it before playback.");
  };

  const approveMessage = async () => {
    if (!message.trim()) return;
    setLoading(true);
    try {
      const response = await fetch(`${API}/api/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: message.trim(), approved: true }),
      });
      if (!response.ok) throw new Error("Backend could not save this message.");
      const item = await response.json();
      setSaved((prev) => [item, ...prev]);
    } catch {
      showNotice("Backend is offline. Start the FastAPI server to save approvals; local preview is still available.");
      setLoading(false);
      return;
    }
    setApproved(true);
    setLoading(false);
    showNotice("Message approved and saved. You can now play the speech preview.");
  };

  const speak = () => {
    if (!approved) { showNotice("Approve this message before playing it."); return; }
    if (!("speechSynthesis" in window)) { showNotice("Speech preview is not supported in this browser."); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    const selected = voices.find((v) => v.name === voice);
    if (selected) utterance.voice = selected;
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => { setSpeaking(false); showNotice("Speech playback could not start."); };
    window.speechSynthesis.speak(utterance);
  };

  const previewVoiceSample = () => {
    if (!sampleText.trim()) { showNotice("Enter a sample sentence first."); return; }
    if (!("speechSynthesis" in window)) { showNotice("Speech preview is not supported in this browser."); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(sampleText.trim());
    const selected = voices.find((v) => v.name === voice);
    if (selected) utterance.voice = selected;
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => { setSpeaking(false); showNotice("Speech preview could not start."); };
    window.speechSynthesis.speak(utterance);
  };

  const saveVoiceSettings = async () => {
    try {
      const response = await fetch(`${API}/api/settings/voice`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voice_name: voice, rate, pitch }),
      });
      if (!response.ok) throw new Error("Could not save voice settings.");
      setVoiceSettingsSaved(true);
      showNotice("Voice preferences saved to your local database.");
    } catch {
      showNotice("Could not save settings. Check that the backend is online.");
    }
  };

  const stopSpeech = () => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    showNotice("Speech preview stopped.");
  };

  const nav = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "My Avatar", icon: UserRound },
    { name: "My Voice", icon: Mic },
    { name: "Message Center", icon: FileText },
    { name: "Settings", icon: Settings },
  ];

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">✦</div><span>AI Meeting <b>Twin</b></span></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {nav.map(({ name, icon: Icon }) => (
            <button key={name} className={`nav-item ${active === name ? "active" : ""}`} onClick={() => setActive(name)}>
              <Icon size={18} /><span>{name}</span>{active === name && <ChevronRight size={15} className="nav-arrow" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-card"><ShieldCheck size={18}/><div><b>Private by design</b><span>Manual approval required</span></div></div>
          <div className="user-row"><div className="user-avatar">S</div><div><b>My Workspace</b><span>Local prototype</span></div><Settings size={16}/></div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Workspace <ChevronRight size={14}/> <b>{active}</b></div>
          <div className="top-actions"><span className={`api-pill ${apiStatus}`}><i/> API {apiStatus}</span><span className="top-avatar">S</span></div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div><div className="eyebrow">YOUR PERSONAL AI PRESENCE</div><h1>{active === "Dashboard" ? "Good evening. Ready when you are." : active}</h1><p>Prepare your message, review the output, and stay in control.</p></div>
            <div className="date-chip"><Radio size={15}/> Manual control enabled</div>
          </div>

          {notice && <div className="notice"><CircleHelp size={16}/><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15}/></button></div>}

          {active === "Dashboard" || active === "Message Center" ? (
            <>
              <div className="stats-grid">
                <div className="stat-card"><div className="stat-icon violet"><Bot size={19}/></div><span>AI Twin status</span><b>Standby</b><small>Waiting for your instruction</small></div>
                <div className="stat-card"><div className="stat-icon blue"><AudioLines size={19}/></div><span>Voice preview</span><b>Browser voice</b><small>Demo speech engine</small></div>
                <div className="stat-card"><div className="stat-icon green"><ShieldCheck size={19}/></div><span>Approval mode</span><b>Always required</b><small>No automatic speaking</small></div>
              </div>

              <div className="work-grid">
                <section className="panel message-panel">
                  <div className="panel-heading"><div><span className="eyebrow">MESSAGE COMPOSER</span><h2>What should your Twin say?</h2></div><span className="draft-tag">NEW MESSAGE</span></div>
                  <label className="field-label" htmlFor="message">Your message</label>
                  <textarea id="message" value={message} onChange={(e) => {setMessage(e.target.value); setApproved(false);}} placeholder="Hello everyone. Here's a quick update on my project..." maxLength={1200}/>
                  <div className="textarea-meta"><span>{message.length}/1200 characters</span><span>Text is sent only after you approve</span></div>
                  <div className="composer-actions"><button className="button secondary" onClick={() => {setMessage("");setApproved(false);}}>Clear</button><button className="button primary" onClick={generatePreview}><WandSparkles size={16}/> Prepare preview</button></div>
                  <div className="preview-box">
                    <div className="preview-title"><div><AudioLines size={17}/><b>Speech preview</b></div><span className={approved ? "approved-label" : "pending-label"}>{approved ? "✓ APPROVED" : "AWAITING APPROVAL"}</span></div>
                    <p>{message.trim() || "Your generated speech preview will appear here after you write a message."}</p>
                    <div className="speech-controls">
                      <div className="voice-select"><label htmlFor="voice">Browser voice</label><select id="voice" value={voice} onChange={(e) => setVoice(e.target.value)}><option value="default">Default voice</option>{voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}</select></div>
                      <div className="rate-control"><label htmlFor="rate">Speed: {rate.toFixed(1)}×</label><input id="rate" type="range" min="0.7" max="1.3" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))}/></div>
                    </div>
                    <div className="approval-row">
                      {!approved ? <button className="button approve" disabled={!message.trim() || loading} onClick={approveMessage}>{loading ? "Saving..." : <><Check size={16}/> Approve message</>}</button> : <span className="approved-copy"><Check size={16}/> Approval recorded</span>}
                      <button className="button secondary" disabled={!approved || speaking} onClick={speak}><Play size={15}/> Play preview</button>
                      {speaking && <button className="button stop" onClick={stopSpeech}><Square size={13}/> Stop</button>}
                    </div>
                    <div className="disclosure"><ShieldCheck size={14}/> This is a browser-generated demo voice, not a cloned voice. No meeting is connected.</div>
                  </div>
                </section>

                <section className="panel avatar-panel">
                  <div className="panel-heading"><div><span className="eyebrow">VISUAL IDENTITY</span><h2>My AI Avatar</h2></div><span className="standby"><i/> STANDBY</span></div>
                  <div className="avatar-stage">
                    {photo ? <img src={photo} alt="Your uploaded avatar preview"/> : <div className="avatar-placeholder"><UserRound size={54}/><span>AVATAR PREVIEW</span></div>}
                    <div className="avatar-overlay"><span className="ai-badge"><Bot size={13}/> AI AVATAR PREVIEW</span></div>
                  </div>
                  <button className="button upload-button" onClick={() => fileRef.current?.click()}><ImagePlus size={16}/> {photo ? "Change photo" : "Upload your photo"}</button>
                  <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => uploadPhoto(e.target.files?.[0])}/>
                  <p className="helper-text">Image stays in this browser session. Max 5 MB. A talking avatar is not generated in this prototype.</p>
                  <div className="connection-row"><span>Meeting connection</span><b className="not-connected">Not connected</b></div>
                  <div className="connection-row"><span>Camera / microphone routing</span><b className="not-connected">Not enabled</b></div>
                </section>
              </div>

              <section className="panel history-panel">
                <div className="panel-heading"><div><span className="eyebrow">ACTIVITY</span><h2>Recently approved messages</h2></div><span className="history-count">{saved.length} saved</span></div>
                {saved.length === 0 ? <div className="empty-state"><FileText size={24}/><b>No approved messages yet</b><span>Approved messages will appear here.</span></div> :
                  <div className="history-list">{saved.slice(0,5).map((item) => <div className="history-item" key={item.id}><div className="history-check"><Check size={15}/></div><div className="history-text"><b>{item.text}</b><span>{new Date(item.created_at).toLocaleString()}</span></div><span className="approved-label">APPROVED</span></div>)}</div>}
              </section>
            </>
          ) : active === "My Avatar" ? (
            <section className="panel standalone-panel"><h2>My Avatar</h2><p className="subtext">Upload a photo to use as a visual placeholder in your local prototype.</p><div className="avatar-stage large">{photo ? <img src={photo} alt="Uploaded avatar"/> : <div className="avatar-placeholder"><UserRound size={54}/><span>NO PHOTO YET</span></div>}</div><button className="button primary" onClick={() => fileRef.current?.click()}><Upload size={16}/> Upload photo</button><p className="helper-text">This prototype displays a still image only. Talking-avatar generation will require a dedicated provider and your explicit consent.</p></section>
          ) : active === "My Voice" ? (
            <div className="voice-page-stack">
              <section className="panel standalone-panel voice-studio">
                <div className="voice-studio-heading">
                  <div><span className="eyebrow">PHASE 2 · VOICE STUDIO</span><h2>Choose how your Twin sounds</h2><p className="subtext">Configure a voice available on this device and save your preferences.</p></div>
                  <span className="voice-engine-badge"><AudioLines size={14}/> BROWSER SPEECH</span>
                </div>
                <div className="voice-info-card"><ShieldCheck size={18}/><div><b>Local voice preview</b><span>This uses built-in browser voices. Your saved voice recording below is a separate personal audio sample; it is not used to synthesize speech.</span></div></div>
                <div className="voice-form-grid">
                  <div className="voice-field full-width"><label className="field-label" htmlFor="voice2">Available voice</label><select className="wide-select" id="voice2" value={voice} onChange={(e) => { setVoice(e.target.value); setVoiceSettingsSaved(false); }}><option value="default">Default device voice</option>{voices.map((v) => <option key={`${v.name}-${v.lang}`} value={v.name}>{v.name} · {v.lang}{v.default ? " · default" : ""}</option>)}</select><span className="voice-hint">{voices.length} voice option(s) detected by this browser. The list depends on your operating system and installed languages.</span></div>
                  <div className="voice-field"><label className="field-label" htmlFor="voice-rate">Speaking speed <b>{rate.toFixed(1)}×</b></label><input className="voice-range" id="voice-rate" type="range" min="0.7" max="1.3" step="0.1" value={rate} onChange={(e) => { setRate(Number(e.target.value)); setVoiceSettingsSaved(false); }}/><div className="range-ends"><span>Slower</span><span>Faster</span></div></div>
                  <div className="voice-field"><label className="field-label" htmlFor="voice-pitch">Voice pitch <b>{pitch.toFixed(1)}</b></label><input className="voice-range" id="voice-pitch" type="range" min="0.7" max="1.3" step="0.1" value={pitch} onChange={(e) => { setPitch(Number(e.target.value)); setVoiceSettingsSaved(false); }}/><div className="range-ends"><span>Lower</span><span>Higher</span></div></div>
                  <div className="voice-field full-width"><label className="field-label" htmlFor="voice-sample">Preview text</label><textarea className="voice-sample-input" id="voice-sample" value={sampleText} onChange={(e) => setSampleText(e.target.value)} maxLength={400}/><span className="voice-hint">This sample is only spoken in your browser. It is not sent to the backend.</span></div>
                </div>
                <div className="voice-studio-actions"><button className="button primary" onClick={previewVoiceSample} disabled={speaking}><Play size={15}/> Preview voice</button>{speaking && <button className="button stop" onClick={stopSpeech}><Square size={13}/> Stop</button>}<button className="button secondary" onClick={saveVoiceSettings}><Check size={15}/> Save preferences</button></div>
                <div className="voice-save-status">{voiceSettingsSaved ? <><Check size={14}/> Preferences saved in the local database.</> : <><CircleHelp size={14}/> Preferences have not been saved yet.</>}</div>
                <p className="helper-text">Your dashboard's approved-message preview will use these saved voice, speed and pitch preferences. Actual voice cloning is not enabled in this version.</p>
              </section>

              <section className="panel recorder-panel">
                <div className="voice-studio-heading">
                  <div><span className="eyebrow">PERSONAL AUDIO SAMPLE</span><h2>Record your own voice</h2><p className="subtext">Capture a short sample, listen to it, and keep it in this browser.</p></div>
                  <span className={`recording-status ${isRecording ? "recording-now" : recordedVoiceUrl ? "sample-ready" : "recording-idle"}`}><i/>{isRecording ? "RECORDING" : recordedVoiceUrl ? "SAMPLE SAVED" : "NOT RECORDED"}</span>
                </div>
                <div className="voice-info-card recorder-privacy"><ShieldCheck size={18}/><div><b>Your recording stays on this device</b><span>Microphone audio is saved in this browser's local IndexedDB storage. It is not uploaded to the backend or sent to an AI service. This is recording and playback only—not voice cloning.</span></div></div>
                <div className="recorder-center">
                  <div className={`record-mic-orb ${isRecording ? "is-recording" : ""}`}><Mic size={30}/></div>
                  <div className="record-time">{String(Math.floor(recordingSeconds / 60)).padStart(2, "0")}:{String(recordingSeconds % 60).padStart(2, "0")}</div>
                  <p>{isRecording ? "Speak clearly into your microphone" : recordedVoiceUrl ? "Your voice sample is ready to replay" : "Allow microphone access to record a sample"}</p>
                  <span className="voice-hint">Maximum recording length: 60 seconds</span>
                </div>
                <div className="recorder-actions">
                  {!isRecording ? <button className="button primary" onClick={startVoiceRecording}><Mic size={15}/> {recordedVoiceUrl ? "Record again" : "Start recording"}</button> : <button className="button stop" onClick={stopVoiceRecording}><Square size={14}/> Stop recording</button>}
                  {recordedVoiceUrl && <a className="button secondary download-recording" href={recordedVoiceUrl} download={`my-voice-sample.${recordingExtension}`}><Download size={15}/> Download sample</a>}
                  {recordedVoiceUrl && <button className="button danger-outline" onClick={removeVoiceRecording}><Trash2 size={15}/> Delete sample</button>}
                </div>
                {isRecording && <div className="recording-progress"><span style={{ width: `${(recordingSeconds / 60) * 100}%` }}/></div>}
                {recordedVoiceUrl && <div className="recording-playback"><div><b>Recording playback</b><span>Listen to check your sample.</span></div><audio controls preload="metadata" src={recordedVoiceUrl}>Your browser does not support audio playback.</audio></div>}
              </section>
            </div>
          ) : (
            <section className="panel standalone-panel"><h2>Settings</h2><p className="subtext">Prototype settings and privacy information.</p><div className="setting-row"><div><b>Manual approval</b><span>Every message requires your approval before playback.</span></div><span className="setting-on">ON</span></div><div className="setting-row"><div><b>AI disclosure</b><span>Generated output should be clearly identified as AI-assisted.</span></div><span className="setting-on">ON</span></div><div className="setting-row"><div><b>Meeting connection</b><span>No meeting platform is connected in this prototype.</span></div><span className="setting-off">OFF</span></div></section>
          )}

          <footer className="footer"><span>AI Meeting Twin <span className="footer-dot">•</span> Local prototype</span><span>Human-approved output only</span></footer>
        </div>
      </section>
    </main>
  );
}
