import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft, ArrowUp, BookOpen, ChevronRight, Copy, Headphones, History,
  Keyboard, MessagesSquare, Mic, RefreshCw, Settings2, Share2, Sparkles, Square,
  Trash2, Volume2, X
} from 'lucide-react'
import '@fontsource-variable/noto-sans-sc'
import './style.css'
import { Orb, TopicArt } from './Artwork'
import { Guide } from './Guide'
import { Dictation } from './Dictation'
import { topics, nextQuestion, updateHistory, buildPrompt } from './conversation'
import { useVoice } from './useVoice'
import { prepareCopy } from './dictationClipboard'

function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback }
    catch { return fallback }
  })
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); setFailed(false) }
    catch { setFailed(true) }
  }, [key, value])
  return [value, setValue, failed]
}

function Circle({ label, children, ...props }) {
  return <button type="button" className="circle" aria-label={label} title={label} {...props}>{children}</button>
}

function Panel({ title, close, back, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog ref={ref} aria-label={title} onCancel={close}
    onClick={e => { if (e.target === ref.current) close() }}>
    <div className="panel">
      <div className="panel-title">
        {back && <Circle label="返回" onClick={back}><ArrowLeft/></Circle>}
        <h2>{title}</h2>
        <Circle label="关闭" onClick={close}><X/></Circle>
      </div>
      <div className="panel-body">{children}</div>
    </div>
  </dialog>
}

const panelTitles = { dictate: '语音转文字', guide: 'WorkBuddy 接入指南', settings: '语音设置', history: '对话记录', share: '交给 WorkBuddy', reply: '朗读 WorkBuddy 回复' }
const defaults = { sound: true, rate: 1, continuous: true, save: true }

function App() {
  const [group, setGroup] = useState(0)
  const [screen, setScreen] = useState('')
  const [settings, setSettings, settingsFailed] = useStoredState('shengtu.settings', defaults)
  const [records, setRecords, saveFailed] = useStoredState('shengtu.history', [])
  const [session, setSession] = useState(null)
  const [draft, setDraft] = useState('')
  const [transcript, setTranscript] = useState('')
  const [notice, setNotice] = useState('')
  const [manualCopy, setManualCopy] = useState('')
  const [copyState, setCopyState] = useState('')
  const copyVersion = useRef(0)
  const [confirmClear, setConfirmClear] = useState(false)
  const voice = useVoice()
  const messages = useRef(null)
  const { sound, continuous, rate, save, autoCopy = true } = settings
  const pref = patch => setSettings(old => ({ ...old, ...patch }))
  const busy = voice.phase !== 'idle'

  useEffect(() => {
    if (messages.current) messages.current.scrollTop = messages.current.scrollHeight
  }, [screen, session, voice.phase])

  function clearNotice() {
    copyVersion.current++
    setCopyState('')
    setNotice('')
    setManualCopy('')
  }

  function show(page, value = '') {
    voice.stop()
    clearNotice()
    setDraft(value)
    setConfirmClear(false)
    setScreen(page)
    if (!page) setSession(null)
  }

  function saveSession(next) {
    const updated = { ...next, time: Date.now() }
    setSession(updated)
    if (save) setRecords(old => updateHistory(old, updated))
  }

  function begin(topic, mode) {
    const next = { id: Date.now(), topic, turns: [] }
    setSession(next)
    show('chat')
    if (mode === 'voice') listen(next)
    if (mode === 'topic' && sound) voice.speak(nextQuestion(next), rate)
  }

  function dictate() {
    show('dictate')
    const prefix = transcript && !transcript.endsWith('\n') ? `${transcript}\n` : transcript
    const pending = autoCopy ? prepareCopy() : null
    const version = copyVersion.current
    voice.listen(text => setTranscript(prefix + text), {
      dictation: true,
      onCancel: pending?.cancel,
      async onComplete(text) {
        if (!pending) return
        setCopyState('writing')
        try {
          await pending.complete(prefix + text)
          if (version === copyVersion.current) setCopyState('copied')
        } catch {
          if (version === copyVersion.current) setCopyState('failed')
        }
      }
    })
  }

  function listen(current) {
    voice.listen(text => {
      if (/^(结束记录|停止记录|结束对话)[。！!.，,]?$/.test(text)) {
        if (current.turns.length) show('share', buildPrompt(current))
        else show('')
        return
      }
      send(current, text, true)
    })
  }

  function send(current, text, spoken) {
    if (!text.trim()) return
    voice.stop()
    const turn = { question: nextQuestion(current), text: text.trim() }
    const next = { ...current, turns: [...current.turns, turn] }
    saveSession(next)
    setDraft('')
    if (sound) voice.speak(nextQuestion(next), rate, spoken && continuous ? () => listen(next) : null)
  }

  async function copy(text) {
    clearNotice()
    try {
      await navigator.clipboard.writeText(text)
      setNotice('已复制。打开 WorkBuddy 的目标对话，长按输入框，选择「粘贴」。')
    } catch {
      setManualCopy(text)
      setNotice('浏览器未允许复制，请长按选中文字，手动复制。')
    }
  }

  async function share(text) {
    clearNotice()
    try {
      await navigator.share({ text })
      setNotice('请在目标应用中确认发送。')
    } catch (error) {
      if (error.name !== 'AbortError') setNotice('未能分享，请复制后粘贴到 WorkBuddy。')
    }
  }

  function readReply() {
    if (!session) return voice.speak(draft, rate)
    saveSession({ ...session, turns: [...session.turns, { reply: draft.trim() }] })
    show('chat')
    voice.speak(draft, rate)
  }

  const title = screen === 'chat' ? topics[session.topic].name : panelTitles[screen]
  const back = ['reply', 'share'].includes(screen) && session ? () => show('chat') : null
  return <>
    <header>
      <div className="brand"><img src="/logo.svg" alt=""/>声途</div>
      <nav>
        <button onClick={() => show('guide')}><BookOpen/>接入指南</button>
        <button onClick={() => show('history')} aria-label="对话记录"><History/><span>对话记录</span></button>
        <Circle label="语音设置" onClick={() => show('settings')}><Settings2/></Circle>
      </nav>
    </header>
    <main>
      <div className="intro">
        <h1>说说你的想法</h1>
        <button className="mode" onClick={() => show('guide')}>{autoCopy ? '转写后自动复制' : '语音转文字'}<span>·</span>可分享至 WorkBuddy<ChevronRight size={16}/></button>
      </div>
      <div className="stage">
        <Orb/>
      </div>
      <div className="controls">
        <Circle label="文字输入" onClick={() => show('dictate')}><Keyboard/></Circle>
        <button className="primary start" onClick={dictate}><Mic/>{transcript ? '继续语音转写' : '开始语音转写'}</button>
        <Circle label="开始语音对话" onClick={() => begin(6, 'voice')}><MessagesSquare/></Circle>
      </div>
      <section className="topics">
        <div className="topic-heading">
          <h2><Sparkles/>快捷话题</h2>
          <button onClick={() => setGroup(1 - group)}><RefreshCw/>换一组</button>
        </div>
        <div className="choices">
          {topics.slice(group * 3, group * 3 + 3).map(({ name, hint }, i) =>
            <button key={name} onClick={() => begin(group * 3 + i, 'topic')}>
              <TopicArt index={i}/>
              <span><strong>{name}</strong><small>{hint}</small></span>
              <ChevronRight/>
            </button>)}
        </div>
      </section>
    </main>
    <footer><Headphones/>建议佩戴耳机，驾驶时请勿操作手机</footer>

    {screen && <Panel key={screen} title={title} close={() => show('')} back={back}>
      {screen === 'dictate' && <Dictation voice={voice} record={dictate} text={transcript} autoCopy={autoCopy} copyState={copyState}
        edit={value => { clearNotice(); voice.stop(); setTranscript(value) }}
        copy={copy} share={share}/>}
      {screen === 'guide' && <Guide copy={copy}/>}
      {screen === 'chat' && <>
        <div className="voice-status">
          <Orb active={busy}/>
          <div aria-live="polite">
            <strong>{voice.phase === 'listening' ? '正在听…' : voice.phase === 'speaking' ? '正在朗读…' : '本地引导'}</strong>
            <small>预设提问，未直连 WorkBuddy</small>
          </div>
        </div>
        <div className="messages" ref={messages} aria-label="对话内容">
          {session.turns.map((turn, i) => turn.reply
            ? <div key={i}><small>你粘贴的 WorkBuddy 回复</small><p>{turn.reply}</p></div>
            : <div key={i}><p>{turn.question}</p><p className="mine">{turn.text}</p></div>)}
          <p aria-live="polite">{nextQuestion(session)}</p>
          {voice.partial && <p className="mine">{voice.partial}</p>}
        </div>
        <p className="muted" role="status">{voice.warning || (session.turns.length
          ? '说“结束记录”可整理对话，不会自动发送。'
          : '语音可能由浏览器的在线服务处理，请勿口述敏感信息。')}</p>
        <form onSubmit={event => { event.preventDefault(); send(session, draft, false) }}>
          <input value={draft} aria-label="说说你的想法" placeholder="也可以输入文字…" maxLength={2000}
            onChange={event => { voice.stop(); setDraft(event.target.value) }} />
          {draft.trim() && <button className="send" aria-label="发送文字"><ArrowUp/></button>}
        </form>
        <div className="actions">
          <button className="primary" onClick={busy ? voice.stop : () => listen(session)} disabled={!!draft.trim()}>
            {busy ? <><Square size={16} fill="currentColor"/>停止</> : <><Mic size={18}/>开始说话</>}
          </button>
          <button className="soft" disabled={!session.turns.length} onClick={() => show('share', buildPrompt(session))}>交给 WorkBuddy</button>
        </div>
        <button className="link" onClick={() => show('reply')}><Volume2 size={16}/>粘贴并朗读回复</button>
      </>}
      {screen === 'share' && <>
        <p>检查并编辑对话。分享时选择 WorkBuddy 并确认发送；如果列表里没有它，请复制到应用或小程序。</p>
        <textarea value={draft} aria-label="分享内容" rows="9" onChange={e => { clearNotice(); setDraft(e.target.value) }} />
        <div className="actions">
          <button className="primary" disabled={!draft.trim()} onClick={() => copy(draft)}><Copy size={17}/>复制内容</button>
          {navigator.share && <button className="soft" disabled={!draft.trim()} onClick={() => share(draft)}><Share2 size={17}/>系统分享</button>}
        </div>
        <button className="link" onClick={() => show('reply')}><Volume2 size={16}/>已有回复？粘贴朗读</button>
      </>}
      {screen === 'reply' && <>
        <p>从 WorkBuddy 复制回复，粘贴到这里。朗读可能使用系统在线语音服务。</p>
        <textarea rows="7" maxLength={6000} value={draft} aria-label="WorkBuddy 回复" placeholder="粘贴回复内容…" onChange={e => { voice.stop(); setDraft(e.target.value) }}/>
        <button className="primary" disabled={!draft.trim()} onClick={busy ? voice.stop : readReply}>
          <Volume2 size={18}/>{busy ? '停止朗读' : session ? '加入对话并朗读' : '朗读回复'}
        </button>
      </>}
      {screen === 'history' && <>
        {records.length === 0 && <div className="empty"><History/><h3>还没有对话记录</h3><p>{save ? '开始一次对话后，可以回到这里继续。' : '已关闭本机记录，可在语音设置中开启。'}</p>
          <button className="primary" onClick={() => begin(6, 'voice')}><Mic size={18}/>开始语音对话</button></div>}
        {records.map(item => <div className="record" key={item.id}>
          <button onClick={() => { setSession(item); show('chat') }}>
            <strong>{topics[item.topic].name}</strong>
            <small>{new Date(item.time).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short' })} 北京时间</small>
            <span>{item.turns[0].text || item.turns[0].reply}</span>
          </button>
          <Circle label="删除这条记录" onClick={() => setRecords(records.filter(x => x.id !== item.id))}><Trash2/></Circle>
        </div>)}
        {records.length > 0 && <button className="link" onClick={() => confirmClear ? setRecords([]) : setConfirmClear(true)}>{confirmClear ? '确认清空所有本机记录' : '清空记录'}</button>}
      </>}
      {screen === 'settings' && <>
        <label>转写后自动复制<input type="checkbox" checked={autoCopy} onChange={() => pref({ autoCopy: !autoCopy })}/></label>
        <p className="muted">每次语音转写结束后，用完整原文替换剪贴板内容。不会自动粘贴或发送。手动编辑后请重新复制。</p>
        <label>自动朗读引导问题<input type="checkbox" checked={sound} onChange={() => pref({ sound: !sound })}/></label>
        <label>语音回答后自动续听<input type="checkbox" checked={sound && continuous} disabled={!sound} onChange={() => pref({ continuous: !continuous })}/></label>
        <label>朗读语速<select value={rate} onChange={event => pref({ rate: Number(event.target.value) })}>{[0.8,1,1.2,1.5].map(n => <option key={n} value={n}>{n} 倍</option>)}</select></label>
        <label>在本机保存对话<input type="checkbox" checked={save} onChange={() => pref({ save: !save })}/></label>
        <p className="muted">仅在此浏览器保存最近 30 条对话文字，不保存录音。关闭后不再更新记录，已有记录可在「对话记录」中删除。</p>
        <p className="muted">语音识别和朗读取决于系统与浏览器，可能使用在线服务。连续引导需要开启朗读并保持页面在前台，不支持锁屏通话。</p>
        <button className="soft" onClick={() => show('reply')}><Volume2 size={17}/>朗读 WorkBuddy 回复</button>
      </>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {manualCopy && <textarea aria-label="手动复制" value={manualCopy} readOnly onFocus={e => e.target.select()}/>}
      {screen === 'reply' && voice.warning && <p role="alert">{voice.warning}</p>}
      {(saveFailed || settingsFailed) && <p role="alert">本机存储不可用，请在关闭前复制重要内容。</p>}
    </Panel>}
  </>
}

createRoot(document.getElementById('root')).render(<App/>)
