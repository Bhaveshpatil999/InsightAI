import React, { useState, useCallback } from 'react'
import { Toaster, toast } from 'react-hot-toast'
import { useDropzone } from 'react-dropzone'
import {
  FileText, Mic, Video, Link, Brain, MessageSquare, BarChart2,
  Sparkles, BookOpen, Map, Languages, Download, ChevronRight,
  Upload, Loader2, CheckCircle, Volume2, CreditCard, Zap, Star
} from 'lucide-react'
import {
  uploadFile, processYouTube, askQuestion, getQuiz, getFlashcards,
  getMindmap, translateText, exportSummary
} from './api'

const SESSION_ID = 'user_' + Math.random().toString(36).substr(2, 9)

const MODES = [
  { id: 'bullets', label: 'Bullet Points', icon: '◉' },
  { id: 'prose', label: 'Detailed Prose', icon: '¶' },
  { id: 'executive', label: 'Executive Brief', icon: '★' },
  { id: 'oneliner', label: 'One-Liner', icon: '—' },
  { id: 'detailed', label: 'Full Detailed', icon: '≡' },
  { id: 'academic', label: 'Academic Style', icon: 'Aa' },
]

const LANGUAGES = ['English','Hindi','Marathi','Spanish','French','German','Japanese','Arabic','Portuguese','Chinese']

const TABS = [
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'summary', label: 'Summary', icon: Sparkles },
  { id: 'chat', label: 'QA Chat', icon: MessageSquare },
  { id: 'analytics', label: 'Analytics', icon: BarChart2 },
  { id: 'quiz', label: 'Quiz', icon: BookOpen },
  { id: 'flashcards', label: 'Flashcards', icon: CreditCard },
  { id: 'mindmap', label: 'Mind Map', icon: Map },
  { id: 'translate', label: 'Translate', icon: Languages },
]

export default function App() {
  const [tab, setTab] = useState('upload')
  const [file, setFile] = useState(null)
  const [ytUrl, setYtUrl] = useState('')
  const [inputMode, setInputMode] = useState('file')
  const [mode, setMode] = useState('bullets')
  const [language, setLanguage] = useState('English')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState(null)
  const [chatMessages, setChatMessages] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [quiz, setQuiz] = useState(null)
  const [quizLoading, setQuizLoading] = useState(false)
  const [selectedAnswers, setSelectedAnswers] = useState({})
  const [showAnswers, setShowAnswers] = useState({})
  const [flashcards, setFlashcards] = useState(null)
  const [flashLoading, setFlashLoading] = useState(false)
  const [flippedCards, setFlippedCards] = useState({})
  const [mindmap, setMindmap] = useState(null)
  const [mmLoading, setMmLoading] = useState(false)
  const [translateLang, setTranslateLang] = useState('Hindi')
  const [translated, setTranslated] = useState('')
  const [transLoading, setTransLoading] = useState(false)

  const onDrop = useCallback(accepted => { if (accepted[0]) setFile(accepted[0]) }, [])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'audio/*': ['.mp3', '.wav', '.m4a'],
      'video/*': ['.mp4', '.webm']
    },
    multiple: false
  })

  const handleProcess = async () => {
    if (inputMode === 'file' && !file) { toast.error('Please upload a file'); return }
    if (inputMode === 'youtube' && !ytUrl) { toast.error('Please enter a YouTube URL'); return }
    setLoading(true); setProgress(0); setResult(null)
    setQuiz(null); setFlashcards(null); setMindmap(null); setTranslated('')
    setChatMessages([{ role: 'assistant', content: "✨ Document analyzed! Ask me anything about it." }])
    try {
      let res
      if (inputMode === 'file') res = await uploadFile(file, mode, language, SESSION_ID, setProgress)
      else res = await processYouTube(ytUrl, mode, language)
      setResult(res.data)
      setTab('summary')
      toast.success('Document processed successfully! 🎉')
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Processing failed')
    } finally { setLoading(false) }
  }

  const handleChat = async () => {
    if (!chatInput.trim() || !result) return
    const q = chatInput.trim(); setChatInput('')
    const newHistory = [...chatMessages, { role: 'user', content: q }]
    setChatMessages(newHistory); setChatLoading(true)
    try {
      const res = await askQuestion(q, result.session_id || SESSION_ID, newHistory)
      setChatMessages([...newHistory, { role: 'assistant', content: res.data.answer }])
    } catch { setChatMessages([...newHistory, { role: 'assistant', content: 'Sorry, something went wrong.' }]) }
    finally { setChatLoading(false) }
  }

  const handleLoadQuiz = async () => {
    if (!result) return; setQuizLoading(true)
    try { const res = await getQuiz(result.session_id || SESSION_ID); setQuiz(res.data.quiz); setSelectedAnswers({}); setShowAnswers({}) }
    catch { toast.error('Failed to generate quiz') } finally { setQuizLoading(false) }
  }

  const handleLoadFlashcards = async () => {
    if (!result) return; setFlashLoading(true)
    try { const res = await getFlashcards(result.session_id || SESSION_ID); setFlashcards(res.data.flashcards); setFlippedCards({}) }
    catch { toast.error('Failed to generate flashcards') } finally { setFlashLoading(false) }
  }

  const handleLoadMindmap = async () => {
    if (!result) return; setMmLoading(true)
    try { const res = await getMindmap(result.session_id || SESSION_ID); setMindmap(res.data.mindmap) }
    catch { toast.error('Failed to generate mind map') } finally { setMmLoading(false) }
  }

  const handleTranslate = async () => {
    if (!result?.summary) return; setTransLoading(true)
    try { const res = await translateText(result.summary, translateLang); setTranslated(res.data.translated) }
    catch { toast.error('Translation failed') } finally { setTransLoading(false) }
  }

  const handleExport = async (fmt) => {
    if (!result?.summary) return
    try { await exportSummary(result.summary, result.filename || 'Summary', fmt); toast.success(`Downloaded as ${fmt.toUpperCase()}!`) }
    catch { toast.error('Export failed') }
  }

  const handleTTS = () => {
    if (!result?.summary) return
    const clean = result.summary.replace(/[•\-*#]/g, '').trim()
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(clean)
    u.rate = 0.9; speechSynthesis.speak(u)
    toast.success('🔊 Reading aloud...')
  }

  const getFileIcon = () => {
    if (!file) return <Upload size={32} className="opacity-70" />
    const ext = file.name.split('.').pop().toLowerCase()
    if (['mp3','wav','m4a'].includes(ext)) return <Mic size={32} />
    if (['mp4','webm'].includes(ext)) return <Video size={32} />
    return <FileText size={32} />
  }

  return (
    <div className="min-h-screen">
      <Toaster position="top-right" toastOptions={{
        style: { background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(20px)', color: 'white', border: '1px solid rgba(255,255,255,0.3)', borderRadius: '14px' }
      }} />

      {/* HEADER */}
      <header className="glass-header px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl float"
            style={{background:'linear-gradient(135deg,#667eea,#f093fb)', boxShadow:'0 4px 20px rgba(102,126,234,0.5)'}}>🧠</div>
          <div>
            <h1 className="text-xl font-bold glow-text" style={{background:'linear-gradient(135deg,#fff,#f0abfc)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>InsightAI</h1>
            <p className="text-xs opacity-60">Powered by Groq · LLaMA 3.3</p>
          </div>
        </div>
        {result && (
          <div className="flex items-center gap-4">
            <div className="glass flex items-center gap-2 px-3 py-1.5 rounded-full text-xs">
              <CheckCircle size={12} className="text-green-300" />
              <span className="opacity-80">{result.filename?.slice(0,28)}{result.filename?.length>28?'...':''}</span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => handleExport('pdf')} className="glass px-3 py-1.5 rounded-full text-xs flex items-center gap-1 hover:bg-white/20 transition-all"><Download size={11}/>PDF</button>
              <button onClick={() => handleExport('docx')} className="glass px-3 py-1.5 rounded-full text-xs flex items-center gap-1 hover:bg-white/20 transition-all"><Download size={11}/>DOCX</button>
              <button onClick={handleTTS} className="glass px-3 py-1.5 rounded-full text-xs flex items-center gap-1 hover:bg-white/20 transition-all"><Volume2 size={11}/>Listen</button>
            </div>
          </div>
        )}
      </header>

      <div className="flex h-[calc(100vh-65px)]">
        {/* SIDEBAR */}
        <nav className="w-56 glass-sidebar pt-6 flex flex-col gap-1 px-3 shrink-0">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              disabled={t.id !== 'upload' && !result}
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all w-full text-left ${tab===t.id ? 'nav-active' : 'opacity-60 hover:opacity-90 hover:bg-white/10'} disabled:opacity-20 disabled:cursor-not-allowed`}>
              <t.icon size={16} />{t.label}
            </button>
          ))}
        </nav>

        {/* MAIN */}
        <main className="flex-1 overflow-y-auto p-6">

          {/* UPLOAD TAB */}
          {tab === 'upload' && (
            <div className="max-w-2xl mx-auto space-y-5 fade-in">
              <div>
                <h2 className="text-3xl font-bold glow-text mb-1" style={{background:'linear-gradient(135deg,#fff,#e0abff)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>Upload & Analyze</h2>
                <p className="opacity-60 text-sm">PDF, DOCX, TXT, Audio, Video or YouTube</p>
              </div>

              {/* Input type tabs */}
              <div className="flex gap-2">
                {[{id:'file',label:'📄 File Upload'},{id:'youtube',label:'▶️ YouTube URL'}].map(it => (
                  <button key={it.id} onClick={() => setInputMode(it.id)}
                    className={`px-5 py-2.5 rounded-2xl text-sm font-medium transition-all ${inputMode===it.id ? 'glass border-white/40 shadow-lg' : 'glass opacity-50 hover:opacity-80'}`}
                    style={inputMode===it.id?{border:'1px solid rgba(255,255,255,0.4)'}:{}}>
                    {it.label}
                  </button>
                ))}
              </div>

              {inputMode === 'file' ? (
                <div {...getRootProps()}
                  className={`glass-card p-10 text-center cursor-pointer transition-all ${isDragActive ? 'border-white/60 scale-[1.02]' : 'hover:border-white/40'}`}
                  style={{border:'2px dashed rgba(255,255,255,0.25)'}}>
                  <input {...getInputProps()} />
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                      style={{background:'linear-gradient(135deg,rgba(102,126,234,0.4),rgba(240,147,251,0.4))',border:'1px solid rgba(255,255,255,0.3)'}}>
                      {getFileIcon()}
                    </div>
                    {file ? (
                      <div>
                        <p className="font-semibold text-lg">{file.name}</p>
                        <p className="opacity-50 text-sm">{(file.size/1024/1024).toFixed(2)} MB</p>
                      </div>
                    ) : (
                      <div>
                        <p className="font-semibold text-lg">{isDragActive ? 'Drop it here!' : 'Drop your file here'}</p>
                        <p className="opacity-50 text-sm mb-3">or click to browse</p>
                        <div className="flex flex-wrap gap-2 justify-center">
                          {['PDF','DOCX','TXT','MP3','MP4','WAV'].map(ext => <span key={ext} className="pill">{ext}</span>)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="glass-card p-5">
                  <label className="text-xs opacity-60 uppercase tracking-wider block mb-2">YouTube URL</label>
                  <input value={ytUrl} onChange={e => setYtUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="input-glass" />
                </div>
              )}

              {/* Summary Mode */}
              <div className="glass-card p-5 space-y-5">
                <div>
                  <label className="text-xs opacity-60 uppercase tracking-wider block mb-3">Summary Mode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {MODES.map(m => (
                      <div key={m.id} onClick={() => setMode(m.id)}
                        className={`option-card ${mode===m.id?'selected':''}`}>
                        <span className="text-2xl block mb-1">{m.icon}</span>
                        <span className="text-sm font-medium">{m.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs opacity-60 uppercase tracking-wider block mb-3">Output Language</label>
                  <div className="flex flex-wrap gap-2">
                    {LANGUAGES.map(l => (
                      <button key={l} onClick={() => setLanguage(l)}
                        className={`px-3 py-1.5 rounded-xl text-sm transition-all ${language===l ? 'glass border-white/50 font-semibold' : 'glass opacity-50 hover:opacity-80'}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button onClick={handleProcess} disabled={loading} className="btn-primary w-full py-4 flex items-center justify-center gap-2 text-base rounded-2xl">
                {loading
                  ? <><Loader2 size={18} className="animate-spin" />{progress > 0 ? `Processing... ${progress}%` : 'Processing...'}</>
                  : <><Brain size={18} />Analyze with Groq AI<Zap size={16} /></>}
              </button>
            </div>
          )}

          {/* SUMMARY TAB */}
          {tab === 'summary' && result && (
            <div className="max-w-3xl mx-auto space-y-5 fade-in">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold">✨ Summary</h2>
                  <p className="opacity-50 text-sm mt-1">{result.filename}</p>
                </div>
                <div className="flex gap-3">
                  {[{l:'Words',v:result.word_count?.toLocaleString()},{l:'Read',v:`${Math.ceil(result.word_count/250)}m`},{l:'Language',v:result.detected_language}].map(s=>(
                    <div key={s.l} className="stat-card px-5">
                      <p className="text-xl font-bold">{s.v}</p>
                      <p className="text-xs opacity-50 mt-0.5">{s.l}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card p-6">
                <div className="space-y-2">
                  {result.summary.split('\n').map((line, i) => (
                    <p key={i} className={`leading-relaxed text-sm ${line.startsWith('-')||line.startsWith('•') ? 'ml-3' : ''} opacity-90`}>{line}</p>
                  ))}
                </div>
              </div>

              {result.keywords && (
                <div className="glass-card p-5 space-y-4">
                  <h3 className="font-semibold text-sm opacity-60 uppercase tracking-wider">🔑 Keywords & Topics</h3>
                  <div className="flex flex-wrap gap-2">
                    {result.keywords.keywords?.map((kw,i) => <span key={i} className="keyword-tag">{kw}</span>)}
                  </div>
                  {result.keywords.topics?.length > 0 && (
                    <div>
                      <p className="text-xs opacity-50 mb-2 uppercase tracking-wider">Main Topics</p>
                      <div className="flex flex-wrap gap-2">
                        {result.keywords.topics.map((t,i) => (
                          <span key={i} className="px-3 py-1 rounded-full text-xs font-medium"
                            style={{background:'linear-gradient(135deg,rgba(102,126,234,0.3),rgba(240,147,251,0.3))',border:'1px solid rgba(255,255,255,0.25)'}}>
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {result.keywords.entities && Object.entries(result.keywords.entities).some(([,v])=>v.length>0) && (
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
                      {Object.entries(result.keywords.entities).map(([type,items]) => items.length>0 ? (
                        <div key={type}>
                          <p className="text-xs opacity-40 uppercase tracking-wider mb-1">{type}</p>
                          <div className="flex flex-wrap gap-1">{items.slice(0,4).map((item,i)=>(
                            <span key={i} className="text-xs px-2 py-0.5 rounded-lg opacity-80" style={{background:'rgba(255,255,255,0.1)'}}>{item}</span>
                          ))}</div>
                        </div>
                      ):null)}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* CHAT TAB */}
          {tab === 'chat' && result && (
            <div className="max-w-3xl mx-auto flex flex-col fade-in" style={{height:'calc(100vh-130px)'}}>
              <div className="mb-4">
                <h2 className="text-2xl font-bold">💬 QA Chatbot</h2>
                <p className="opacity-50 text-sm">Ask anything about your document</p>
              </div>
              <div className="glass-card flex-1 p-4 overflow-y-auto space-y-4 mb-4" style={{minHeight:0}}>
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`flex gap-3 ${msg.role==='user'?'justify-end':'justify-start'}`}>
                    {msg.role==='assistant' && (
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 mt-1 float"
                        style={{background:'linear-gradient(135deg,#667eea,#f093fb)'}}>🧠</div>
                    )}
                    <div className={msg.role==='user'?'chat-bubble-user':'chat-bubble-ai'}>{msg.content}</div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0"
                      style={{background:'linear-gradient(135deg,#667eea,#f093fb)'}}>🧠</div>
                    <div className="chat-bubble-ai flex items-center gap-1">
                      {[0,1,2].map(i=><div key={i} className="w-2 h-2 rounded-full bg-white/60 animate-bounce" style={{animationDelay:`${i*0.15}s`}}/>)}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-3">
                <input value={chatInput} onChange={e=>setChatInput(e.target.value)}
                  onKeyDown={e=>e.key==='Enter'&&!e.shiftKey&&handleChat()}
                  placeholder="Ask a question about the document..."
                  className="input-glass flex-1" />
                <button onClick={handleChat} disabled={chatLoading||!chatInput.trim()} className="btn-primary px-5 shrink-0 rounded-2xl">
                  {chatLoading?<Loader2 size={16} className="animate-spin"/>:<ChevronRight size={16}/>}
                </button>
              </div>
            </div>
          )}

          {/* ANALYTICS TAB */}
          {tab === 'analytics' && result && (
            <div className="max-w-3xl mx-auto space-y-5 fade-in">
              <div><h2 className="text-2xl font-bold">📊 Analytics</h2><p className="opacity-50 text-sm">NLP insights from your document</p></div>
              <div className="grid grid-cols-3 gap-4">
                {[{l:'Word Count',v:result.word_count?.toLocaleString(),s:'total words'},{l:'Reading Time',v:`${Math.ceil(result.word_count/250)} min`,s:'at 250 wpm'},{l:'Characters',v:result.char_count?.toLocaleString(),s:'total chars'}].map(s=>(
                  <div key={s.l} className="glass-card p-5 text-center">
                    <p className="text-xs opacity-50 uppercase tracking-wider mb-2">{s.l}</p>
                    <p className="text-3xl font-bold">{s.v}</p>
                    <p className="text-xs opacity-40 mt-1">{s.s}</p>
                  </div>
                ))}
              </div>
              {result.sentiment && (
                <div className="glass-card p-6 space-y-5">
                  <h3 className="font-semibold opacity-70 uppercase tracking-wider text-sm">Sentiment Analysis</h3>
                  <div className="flex items-center gap-8">
                    <div className="text-center">
                      <div className="text-6xl font-bold" style={{background:'linear-gradient(135deg,#a8edea,#fed6e3)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>
                        {result.sentiment.score}
                      </div>
                      <p className="text-xs opacity-50 mt-1">Sentiment Score</p>
                    </div>
                    <div className="flex-1 space-y-3">
                      {[
                        {label:'Positive',val:result.sentiment.positive_percent,color:'linear-gradient(90deg,#a8edea,#fed6e3)'},
                        {label:'Neutral',val:result.sentiment.neutral_percent,color:'linear-gradient(90deg,#fbc2eb,#a6c1ee)'},
                        {label:'Negative',val:result.sentiment.negative_percent,color:'linear-gradient(90deg,#ff9a9e,#fecfef)'},
                      ].map(s=>(
                        <div key={s.label}>
                          <div className="flex justify-between text-xs mb-1"><span className="opacity-60">{s.label}</span><span className="font-semibold">{s.val}%</span></div>
                          <div className="bar-track"><div className="bar-fill" style={{width:`${s.val}%`,background:s.color}}/></div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-3 border-t border-white/10">
                    <span className="text-xs opacity-50">Tone:</span>
                    <span className="pill text-xs">{result.sentiment.tone}</span>
                    {result.sentiment.emotions?.map((em,i)=><span key={i} className="pill text-xs">{em}</span>)}
                  </div>
                  {result.sentiment.explanation && <p className="text-xs opacity-50 italic">{result.sentiment.explanation}</p>}
                </div>
              )}
            </div>
          )}

          {/* QUIZ TAB */}
          {tab === 'quiz' && result && (
            <div className="max-w-3xl mx-auto space-y-5 fade-in">
              <div className="flex items-center justify-between">
                <div><h2 className="text-2xl font-bold">🧩 Quiz</h2><p className="opacity-50 text-sm">Test your understanding</p></div>
                <button onClick={handleLoadQuiz} disabled={quizLoading} className="btn-primary flex items-center gap-2 rounded-2xl">
                  {quizLoading?<><Loader2 size={14} className="animate-spin"/>Generating...</>:<><Star size={14}/>Generate Quiz</>}
                </button>
              </div>
              {quiz?.map((q,qi)=>(
                <div key={qi} className="glass-card p-5 space-y-3">
                  <p className="font-semibold text-sm">{qi+1}. {q.question}</p>
                  <div className="grid gap-2">
                    {q.options?.map((opt,oi)=>{
                      const letter=opt[0]; const isSelected=selectedAnswers[qi]===letter
                      const isCorrect=showAnswers[qi]&&letter===q.correct; const isWrong=showAnswers[qi]&&isSelected&&letter!==q.correct
                      return (
                        <button key={oi} onClick={()=>!showAnswers[qi]&&setSelectedAnswers(p=>({...p,[qi]:letter}))}
                          className={`text-left px-4 py-2.5 rounded-xl text-sm transition-all border ${
                            isCorrect?'border-green-400/60 bg-green-400/20':
                            isWrong?'border-red-400/60 bg-red-400/20':
                            isSelected?'border-white/50 bg-white/20':
                            'border-white/15 hover:border-white/30 hover:bg-white/10'}`}>
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                  {selectedAnswers[qi]&&!showAnswers[qi]&&(
                    <button onClick={()=>setShowAnswers(p=>({...p,[qi]:true}))} className="text-xs opacity-60 hover:opacity-100">Check Answer →</button>
                  )}
                  {showAnswers[qi]&&<p className="text-xs opacity-50 italic pt-1 border-t border-white/10">{q.explanation}</p>}
                </div>
              ))}
              {!quiz&&!quizLoading&&<div className="glass-card p-12 text-center opacity-40">Click "Generate Quiz" to create questions</div>}
            </div>
          )}

          {/* FLASHCARDS TAB */}
          {tab === 'flashcards' && result && (
            <div className="max-w-3xl mx-auto space-y-5 fade-in">
              <div className="flex items-center justify-between">
                <div><h2 className="text-2xl font-bold">🃏 Flashcards</h2><p className="opacity-50 text-sm">Click a card to flip it</p></div>
                <button onClick={handleLoadFlashcards} disabled={flashLoading} className="btn-primary flex items-center gap-2 rounded-2xl">
                  {flashLoading?<><Loader2 size={14} className="animate-spin"/>Generating...</>:<><CreditCard size={14}/>Generate Cards</>}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {flashcards?.map((card,i)=>(
                  <div key={i} className={`flip-card ${flippedCards[i]?'flipped':''}`} onClick={()=>setFlippedCards(p=>({...p,[i]:!p[i]}))}>
                    <div className="flip-inner">
                      <div className="flip-front">
                        <p className="text-xs opacity-40 uppercase tracking-wider mb-2">Question</p>
                        <p className="font-medium text-sm">{card.front}</p>
                      </div>
                      <div className="flip-back">
                        <p className="text-xs opacity-40 uppercase tracking-wider mb-2">Answer</p>
                        <p className="text-sm opacity-90">{card.back}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {!flashcards&&!flashLoading&&<div className="glass-card p-12 text-center opacity-40">Click "Generate Cards" to create flashcards</div>}
            </div>
          )}

          {/* MINDMAP TAB */}
          {tab === 'mindmap' && result && (
            <div className="max-w-4xl mx-auto space-y-5 fade-in">
              <div className="flex items-center justify-between">
                <div><h2 className="text-2xl font-bold">🗺️ Mind Map</h2><p className="opacity-50 text-sm">Visual topic structure</p></div>
                <button onClick={handleLoadMindmap} disabled={mmLoading} className="btn-primary flex items-center gap-2 rounded-2xl">
                  {mmLoading?<><Loader2 size={14} className="animate-spin"/>Generating...</>:<><Map size={14}/>Generate Mind Map</>}
                </button>
              </div>
              {mindmap && (
                <div className="glass-card p-8">
                  <div className="flex flex-col items-center gap-6">
                    <div className="px-8 py-4 rounded-2xl text-base font-bold shadow-2xl"
                      style={{background:'linear-gradient(135deg,#667eea,#764ba2,#f093fb)',boxShadow:'0 0 40px rgba(102,126,234,0.5)'}}>
                      {mindmap.center}
                    </div>
                    <div className="grid grid-cols-2 gap-4 w-full">
                      {mindmap.branches?.map((branch,bi)=>(
                        <div key={bi} className="glass-card p-4" style={{background:'rgba(255,255,255,0.08)'}}>
                          <p className="font-semibold text-sm mb-3 pb-2 border-b border-white/15"
                            style={{background:'linear-gradient(135deg,#a8edea,#fed6e3)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>
                            {branch.topic}
                          </p>
                          <ul className="space-y-1.5">
                            {branch.subtopics?.map((sub,si)=>(
                              <li key={si} className="flex items-start gap-2 text-xs opacity-70">
                                <span className="mt-0.5 opacity-50">›</span>{sub}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {!mindmap&&!mmLoading&&<div className="glass-card p-12 text-center opacity-40">Click "Generate Mind Map" to visualize</div>}
            </div>
          )}

          {/* TRANSLATE TAB */}
          {tab === 'translate' && result && (
            <div className="max-w-3xl mx-auto space-y-5 fade-in">
              <div><h2 className="text-2xl font-bold">🌐 Translate</h2><p className="opacity-50 text-sm">Translate the summary to another language</p></div>
              <div className="glass-card p-5 space-y-4">
                <label className="text-xs opacity-60 uppercase tracking-wider block">Target Language</label>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map(l=>(
                    <button key={l} onClick={()=>setTranslateLang(l)}
                      className={`px-3 py-1.5 rounded-xl text-sm transition-all ${translateLang===l?'glass border-white/50 font-semibold':'glass opacity-50 hover:opacity-80'}`}>
                      {l}
                    </button>
                  ))}
                </div>
                <button onClick={handleTranslate} disabled={transLoading} className="btn-primary flex items-center gap-2 rounded-2xl">
                  {transLoading?<><Loader2 size={14} className="animate-spin"/>Translating...</>:<><Languages size={14}/>Translate Summary</>}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="glass-card p-5">
                  <p className="text-xs opacity-50 uppercase tracking-wider mb-3">Original</p>
                  <div className="text-sm opacity-80 leading-relaxed space-y-1">
                    {result.summary.split('\n').slice(0,8).map((l,i)=><p key={i}>{l}</p>)}
                  </div>
                </div>
                <div className="glass-card p-5">
                  <p className="text-xs opacity-50 uppercase tracking-wider mb-3">Translated ({translateLang})</p>
                  {translated
                    ? <div className="text-sm opacity-80 leading-relaxed space-y-1">{translated.split('\n').map((l,i)=><p key={i}>{l}</p>)}</div>
                    : <p className="text-sm opacity-30">Translation will appear here...</p>}
                </div>
              </div>
            </div>
          )}

          {/* EMPTY STATE */}
          {!result && tab !== 'upload' && (
            <div className="flex flex-col items-center justify-center h-full text-center fade-in">
              <div className="text-6xl mb-4 float">📄</div>
              <h3 className="text-xl font-semibold mb-2">No document loaded</h3>
              <p className="opacity-40 text-sm mb-6">Upload a file first to use this feature</p>
              <button onClick={() => setTab('upload')} className="btn-primary rounded-2xl">Go to Upload</button>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
