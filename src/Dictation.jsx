import React, { useEffect, useRef } from 'react'
import { Copy, Mic, Share, Square, Trash2 } from 'lucide-react'
import { Orb } from './Artwork'

export function Dictation({ voice, record, text, edit, copy, share, autoCopy, copyState }) {
  const editor = useRef(null)
  const recording = voice.phase === 'listening'
  const finishing = voice.phase === 'finishing'
  const busy = recording || finishing
  const canTransfer = !busy && !!text.trim()
  const canShare = !!navigator.share && (!text || !navigator.canShare || navigator.canShare({ text }))

  useEffect(() => {
    if (busy) editor.current.scrollTop = editor.current.scrollHeight
  }, [busy, text])

  return <div className="dictation">
    <div className="voice-status">
      <Orb active={busy}/>
      <div aria-live="polite">
        <strong>{recording ? '正在听…' : finishing ? '正在确认文字…' : text ? '核对转写文字' : '准备听写'}</strong>
        <small>{busy && autoCopy ? '说完自动复制全文' : '只传原文，不会自动发送'}</small>
      </div>
      <button className="soft" disabled={finishing} onClick={busy ? voice.finish : record}>
        {busy ? <><Square size={14} fill="currentColor"/>完成</> : <><Mic size={17}/>{text ? '继续说' : '开始说话'}</>}
      </button>
    </div>
    <textarea ref={editor} rows={5} aria-label="转写文字" readOnly={busy}
      value={text} onChange={event => edit(event.target.value)}
      placeholder={busy ? '识别的文字会显示在这里…' : '可直接编辑，或轻点苹果键盘的麦克风听写。'}/>
    <div className="editor-footer">
      <small>{text.length} 字 · 不存入对话记录</small>
      <button onClick={() => edit('')} disabled={busy || !text}><Trash2 size={15}/>清空</button>
    </div>
    {voice.warning && <p className="warning" role="alert">{voice.warning}</p>}
    {copyState === 'writing' && <p className="muted" role="status">正在复制全文…</p>}
    {copyState === 'copied' && <p className="notice" role="status">已自动复制全文。切到 WorkBuddy，长按对话框，选择「粘贴」。</p>}
    {copyState === 'failed' && <p className="warning" role="alert">未能自动复制，请点「复制文字」。</p>}
    <div className="actions">
      {canShare && <button className="primary" disabled={!canTransfer} onClick={() => share(text)}>
        <Share size={17}/>系统分享
      </button>}
      <button className={canShare ? 'soft' : 'primary'} disabled={!canTransfer} onClick={() => copy(text)}>
        <Copy size={17}/>复制文字
      </button>
    </div>
    {(canShare || copyState !== 'copied') && <p className="transfer-tip">{canShare
      ? '想直接带入输入框？点「系统分享」，在菜单中选择 WorkBuddy。'
      : '剪贴板不会自动发送文字。请在 WorkBuddy 的目标对话里粘贴。'}</p>}
    <small>语音识别可能使用浏览器的在线服务，请勿口述敏感信息。</small>
  </div>
}
