import { useEffect, useRef, useState } from 'react'

const errors = {
  'not-allowed': '麦克风未获授权，请在浏览器中允许访问，或改用文字。',
  'service-not-allowed': '浏览器未允许语音识别，请改用文字。',
  'audio-capture': '麦克风不可用，请检查耳机和系统权限。',
  network: '语音识别服务连接失败，请重试或改用文字。',
  'no-speech': '没有听清，请再说一次。'
}

export function useVoice() {
  const [phase, setPhase] = useState('idle')
  const [partial, setPartial] = useState('')
  const [warning, setWarning] = useState('')
  const current = useRef(null)

  function stop() {
    const job = current.current
    current.current = null
    job?.cancel()
    setPhase('idle')
    setPartial('')
    setWarning('')
  }

  useEffect(() => {
    function background() {
      if (document.hidden && current.current) {
        stop()
        setWarning('页面已切到后台，语音已暂停。')
      }
    }
    document.addEventListener('visibilitychange', background)
    return () => {
      document.removeEventListener('visibilitychange', background)
      stop()
    }
  }, [])

  function listen(onText) {
    stop()
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) {
      setWarning('当前浏览器不支持语音识别。可用手机键盘听写，或直接输入文字。')
      return
    }
    try {
      const recognizer = new Recognition()
      const job = { cancel: () => recognizer.abort() }
      current.current = job
      recognizer.lang = 'zh-CN'
      recognizer.interimResults = true
      recognizer.onresult = event => {
        if (job !== current.current) return
        const results = Array.from(event.results)
        const text = results.map(result => result[0].transcript).join('').trim()
        setPartial(text)
        if (text && results.every(result => result.isFinal)) {
          stop()
          onText(text.slice(0, 2000))
        }
      }
      recognizer.onerror = event => {
        if (job !== current.current) return
        stop()
        setWarning(errors[event.error] || '识别中断，请重试或改用文字。')
      }
      recognizer.onend = () => {
        if (job !== current.current) return
        stop()
        setWarning(errors['no-speech'])
      }
      setPhase('listening')
      recognizer.start()
    } catch {
      stop()
      setWarning('无法启动语音识别，请检查浏览器权限或使用文字。')
    }
  }

  function speak(text, rate, then) {
    stop()
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setWarning('浏览器不支持朗读，请查看文字。')
      return
    }
    const job = { cancel: () => window.speechSynthesis.cancel() }
    current.current = job
    setPhase('speaking')
    // Keep each utterance short, especially for long replies pasted from WorkBuddy.
    const chunks = text.match(/[^。！？\n]{1,100}[。！？]?|[。！？]/gu) || []
    function readNext() {
      if (current.current !== job) return
      const chunk = chunks.shift()
      if (!chunk) {
        current.current = null
        setPhase('idle')
        then?.()
        return
      }
      const speech = new SpeechSynthesisUtterance(chunk)
      speech.lang = 'zh-CN'
      speech.rate = rate
      speech.onend = readNext
      speech.onerror = () => {
        if (job !== current.current) return
        stop()
        setWarning('朗读失败，请检查系统中文语音包或查看文字。')
      }
      window.speechSynthesis.speak(speech)
    }
    readNext()
  }
  return { phase, partial, warning, listen, speak, stop }
}
