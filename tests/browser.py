"""Run against a local Vite server. No microphone, external service or user data needed."""
import os
from playwright.sync_api import sync_playwright, expect

url = os.getenv("APP_URL", "http://localhost:5173")
fake_voice = """
window.SpeechRecognition = class {
  start() { window.recognizer = this; window.starts++ }
  abort() { this.onend() }
}
window.starts = 0
window.readOut = []
window.say = text => {
  const result = [{ transcript: text }]
  result.isFinal = true
  window.recognizer.onresult({ results: [result] })
}
speechSynthesis.speak = utterance => {
  window.readOut.push(utterance.text)
  window.utterance = utterance
}
navigator.share = async ({text}) => {window.shared = text}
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
    assert page.evaluate("shared") == "已确认的会议内容"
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
    click("关闭")
    click("关闭自动朗读")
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


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome")
    for width, height in [(390, 844), (1440, 900)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        errors = []
        page.on("pageerror", lambda error: errors.append(error))
        page.add_init_script(fake_voice)
        exercise(page)
        assert not errors, errors
        print(f"{width}x{height}: passed")
        page.close()
    browser.close()
