"""Run against a local Vite server. No microphone, external service or user data needed."""
import os
from playwright.sync_api import sync_playwright, expect

url = os.getenv("APP_URL", "http://localhost:5173")
fake_voice = """
window.SpeechRecognition = class {
  start() { window.recognizer = this; window.starts++ }
  stop() { this.stopping = true }
  abort() { this.onend() }
}
window.starts = 0
window.readOut = []
window.say = (text, final=true) => {
  const result = [{ transcript: text }]
  result.isFinal = final
  window.recognizer.onresult({ results: [result] })
}
Object.defineProperty(window, 'speechSynthesis', {value: {
  cancel() {},
  speak(utterance) {
    window.readOut.push(utterance.text)
    window.utterance = utterance
  }
}})
Object.defineProperty(navigator, 'share', {configurable: true, value: async data => {
  if (window.shareError) throw new DOMException('', window.shareError)
  window.shared = data
}})
"""


def exercise(page):
    page.set_default_timeout(4000)
    page.goto(url, wait_until="networkidle")
    assert page.evaluate("document.body.scrollWidth <= innerWidth")

    def click(name):
        page.get_by_role("button", name=name, exact=True).click()

    def dialog(title):
        expect(page.get_by_role("dialog", name=title)).to_be_visible()

    click("接入指南")
    dialog("WorkBuddy 接入指南")
    page.locator("summary", has_text="微信小程序").click()
    expect(page.get_by_text("小程序码与说明")).to_be_visible()
    click("关闭")
    click("开始语音对话")
    dialog("随心聊聊")
    page.evaluate("say('想安排一次会议')")
    expect(page.get_by_text("正在朗读…")).to_be_visible()
    assert "最让你在意" in page.evaluate("readOut.at(-1)")
    page.evaluate("utterance.onend()")
    expect(page.get_by_text("正在听…")).to_be_visible()
    assert page.evaluate("starts") == 2
    page.evaluate("say('结束记录。')")
    dialog("交给 WorkBuddy")
    assert "想安排一次会议" in page.get_by_label("分享内容").input_value()
    page.get_by_label("分享内容").fill("已确认的会议内容")
    click("系统分享")
    assert page.evaluate("shared") == {"text": "已确认的会议内容"}
    click("已有回复？粘贴朗读")
    page.get_by_role("textbox").fill("请确认时间。")
    click("加入对话并朗读")
    assert page.evaluate("readOut.at(-1)") == "请确认时间。"
    click("停止")
    click("关闭")
    click("开始语音对话")
    page.evaluate("say('暂停测试')")
    click("关闭")
    # A late speech callback must never start the microphone in the background.
    page.evaluate("utterance.onend()")
    assert page.evaluate("starts") == 3
    click("开始语音对话")
    page.evaluate("recognizer.onerror({error:'not-allowed'})")
    expect(page.get_by_text("麦克风未获授权", exact=False)).to_be_visible()
    page.get_by_role("textbox").fill("用文字继续")
    click("发送文字")
    click("关闭")
    page.reload(wait_until="networkidle")
    click("对话记录")
    page.get_by_text("用文字继续").click()
    dialog("随心聊聊")
    click("关闭")
    click("对话记录")
    click("清空记录")
    click("确认清空所有本机记录")
    expect(page.get_by_text("还没有对话记录")).to_be_visible()
    click("关闭")
    click("语音设置")
    page.get_by_label("在本机保存对话").uncheck()
    page.get_by_label("自动朗读引导问题").uncheck()
    click("关闭")
    click("换一组")
    page.get_by_text("会议预演", exact=True).click()
    dialog("会议预演")
    page.get_by_role("textbox").fill("不保存的会议")
    click("发送文字")
    click("关闭")
    click("对话记录")
    expect(page.get_by_text("还没有对话记录")).to_be_visible()
    click("关闭")
    page.evaluate("window.SpeechRecognition = window.webkitSpeechRecognition = undefined")
    click("开始语音对话")
    expect(page.get_by_text("当前浏览器不支持语音识别", exact=False)).to_be_visible()
    click("关闭")


def dictate(page):
    page.set_default_timeout(5000)
    page.goto(url, wait_until="networkidle")
    def click(name):
        page.get_by_role("button", name=name, exact=True).click()

    click("开始语音转写")
    editor = page.get_by_label("转写文字", exact=True)
    page.evaluate("say('帮我记', false)")
    expect(editor).to_have_value("帮我记")
    expect(page.get_by_text("复制文字")).to_be_disabled()
    click("完成")
    assert page.evaluate("recognizer.stopping")
    page.evaluate("say('帮我记录一下今天的会议。')")
    expect(editor).to_have_value("帮我记录一下今天的会议。")
    expect(page.get_by_role("status")).to_contain_text("已自动复制全文")
    click("继续说")
    page.evaluate("say('结束记录。')")
    expect(editor).to_have_value("帮我记录一下今天的会议。\n结束记录。")
    expect(page.get_by_role("status")).to_contain_text("已自动复制全文")
    assert_paste(page, editor.input_value())
    assert page.evaluate("readOut.length") == 0
    message = "请帮我记录这次会议。\n整理 3 项待办，保留 WorkBuddy 原文。"
    editor.fill(message)
    expect(page.get_by_role("status")).to_have_count(0)
    click("系统分享")
    assert page.evaluate("shared") == {"text": message}
    page.evaluate("window.shareError = 'AbortError'")
    click("系统分享")
    expect(page.get_by_role("status")).to_have_count(0)
    page.evaluate("window.shareError = 'NotAllowedError'")
    click("系统分享")
    expect(page.get_by_role("status")).to_contain_text("未能分享")
    expect(editor).to_have_value(message)
    click("复制文字")
    expect(page.get_by_role("status")).to_contain_text("已复制")
    assert_paste(page, message)
    click("关闭")
    assert page.evaluate("JSON.parse(localStorage.getItem('shengtu.history'))") == []
    click("文字输入")
    expect(editor).to_have_value(message)
    click("清空")
    expect(editor).to_have_value("")
    click("开始说话")
    page.evaluate("recognizer.onerror({error:'not-allowed'})")
    expect(page.get_by_role("alert")).to_contain_text("麦克风未获授权")
    assert_paste(page, message)
    editor.fill("键盘听写")
    page.evaluate("Object.defineProperty(navigator, 'clipboard', {value:undefined})")
    click("复制文字")
    expect(page.get_by_label("手动复制")).to_have_value("键盘听写")
    click("关闭")
    page.evaluate("delete navigator.share; window.SpeechRecognition = window.webkitSpeechRecognition = undefined")
    click("继续语音转写")
    expect(page.get_by_role("alert")).to_contain_text("不支持语音识别")
    expect(editor).to_have_value("键盘听写")
    expect(page.get_by_text("复制文字")).to_be_enabled()


def assert_paste(page, expected):
    # Use real paste in a separate page, not a mocked clipboard read.
    target = page.context.new_page()
    target.set_content('<textarea aria-label="测试对话框"></textarea>')
    target.get_by_role("textbox").press("Control+v")
    expect(target.get_by_role("textbox")).to_have_value(expected)
    target.close()
    page.bring_to_front()


def clipboard_fallback(page):
    page.goto(url, wait_until="networkidle")
    def click(name):
        page.get_by_role("button", name=name, exact=True).click()

    page.evaluate("""() => {
      window.writes = []
      Object.defineProperty(navigator, 'clipboard', {value: {
        write: async () => { throw new Error('denied') },
        writeText: async text => writes.push(text)
      }})
    }""")
    click("开始语音转写")
    page.evaluate("say('无法自动复制')")
    expect(page.get_by_role("alert")).to_contain_text("未能自动复制")
    click("复制文字")
    expect(page.get_by_role("status")).to_contain_text("已复制")
    assert page.evaluate("writes") == ["无法自动复制"]
    page.evaluate("delete navigator.clipboard.write")
    click("继续说")
    page.evaluate("say('未确认', false)")
    click("关闭")
    page.evaluate("say('晚到的识别结果')")
    assert page.evaluate("writes") == ["无法自动复制"]
    click("语音设置")
    page.get_by_label("转写后自动复制").uncheck()
    click("关闭")
    click("继续语音转写")
    page.evaluate("say('不要复制')")
    expect(page.get_by_role("status")).to_have_count(0)
    assert page.evaluate("writes") == ["无法自动复制"]
    click("关闭")


with sync_playwright() as playwright:
    webkit = os.getenv("WEBKIT") == "1"
    browser = playwright.webkit.launch() if webkit else playwright.chromium.launch(channel="chrome")
    for width, height in [(390, 844), (1440, 900)]:
        context = browser.new_context(viewport={"width": width, "height": height})
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(error))
        page.add_init_script(fake_voice)
        dictate(page)
        clipboard_fallback(page)
        exercise(page)
        assert not errors, errors
        print(f"{width}x{height}: passed")
        context.close()
    browser.close()
