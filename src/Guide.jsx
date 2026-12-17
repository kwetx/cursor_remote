import React from 'react'
import { ArrowUpRight, Bot, Headphones, MessageCircle, MessagesSquare, Smartphone, Copy } from 'lucide-react'
import { commutePrompt } from './conversation'

const options = [
  {
    icon: Smartphone, title: 'WorkBuddy 手机应用', tag: '首选',
    text: '苹果和安卓应用商店搜索「WorkBuddy」，确认开发者为腾讯。选「云端工作」无需电脑在线。允许麦克风权限，按住说话、松开发送，之后在同一任务里追问。',
    note: '苹果应用商店的版本记录列有语音播报和实时转写。请在自己的版本里检查播报入口，安卓播报、自动续听和锁屏通话未核实。',
    links: [['语音与分享步骤', 'https://www.workbuddy.cn/docs/workbuddyapp/features/Create-Task'], ['苹果商店版本记录', 'https://apps.apple.com/cn/app/id6761374913'], ['安卓下载说明', 'https://www.workbuddy.cn/docs/workbuddyapp/Overview']]
  },
  {
    icon: MessagesSquare, title: '微信小程序', tag: '免安装',
    text: '微信下拉搜索「腾讯 WorkBuddy」，登录后选云上模式，发语音任务并在任务里追问。需要电脑文件时，改选本机模式，用相同账号登录并保持电脑在线。',
    note: '小程序是逐条发任务的入口，未查到自动播报并继续听的官方说明。',
    links: [['小程序码与说明', 'https://www.workbuddy.cn/docs/workbuddymini/quick-start/Overview']]
  },
  {
    icon: MessageCircle, title: '微信助理', tag: '连接电脑',
    text: '在电脑端 WorkBuddy 的「助理设置」里连接「微信助理」，再用微信扫码。保持电脑联网、WorkBuddy 运行，在微信里发语音指令，查看返回的任务结果。',
    note: '依赖微信语音转文字，适合处理电脑上的任务，不是语音通话。',
    links: [['腾讯绑定步骤', 'https://www.workbuddy.cn/docs/workbuddy/Assistant-Guide']]
  },
  {
    icon: Headphones, title: '豆包语音通话', tag: '连续聊天',
    text: '如果希望戴着耳机聊一路、能插话打断，可以在豆包应用中使用语音通话。结束后请它整理摘要，再手动分享给 WorkBuddy。',
    note: '这是独立助手，不会自动继承 WorkBuddy 的文件、记忆或会话。请勿转发工作机密。',
    links: [['豆包语音能力说明', 'https://research.doubao.com/zh/blog/introducing-seed-full-duplex-speech-llm-attentive-listening-robust-interference-suppression-enabling-more-natural-interaction']]
  },
  {
    icon: Bot, title: '企业智能体', tag: '定制开发',
    text: '有企业权限时，可评估用手机语音转文字，服务端通过官方接口维持同一智能体会话，收到文字回复后朗读，再开启下一轮识别。',
    note: '需要企业授权与开发，不等于接管个人手机应用里的会话。本工具没有绑定企业服务。',
    links: [['企业智能体接入', 'https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/CloudAgent'], ['开放接口限制', 'https://www.workbuddy.cn/apiDocs/index.html']]
  }
]

export function Guide({ copy }) {
  return <div className="guide">
    <p>点「开始语音转写」，说完等到「已自动复制全文」，就能切到 WorkBuddy，在已有对话的输入框里长按粘贴。若自动复制失败或手动修改了文字，请再点「复制文字」。可在语音设置中关闭自动复制。</p>
    <p>想直接填入输入框，请点「系统分享」并选择 WorkBuddy。剪贴板不会把内容主动发给应用，网页也不能代你选择分享目标或发送。</p>
    <p>如果浏览器不支持语音识别，可点首页左侧键盘按钮，用苹果键盘的麦克风听写。也可以在 WorkBuddy 输入框直接使用键盘听写。</p>
    {options.map(({ icon: Icon, title, tag, text, note, links }, i) =>
      <details key={title} open={i === 0}>
        <summary><Icon size={19} />{title}<small>{tag}</small></summary>
        <p>{text}</p>
        <p>{note}</p>
        {links.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noreferrer">{label}<ArrowUpRight size={14}/></a>)}
      </details>
    )}
    <h3>通勤开场白</h3>
    <p>{commutePrompt}</p>
    <button className="soft" onClick={() => copy(commutePrompt)}><Copy size={16}/>复制开场白</button>
    <h3>需要引导时</h3>
    <p>点首页右侧对话按钮或快捷话题，声途会用预设问题引导口述。「交给 WorkBuddy」会附上问题和开场白，与只传原文的语音转写不同。</p>
    <p className="muted">资料核对：2026 年 12 月 17 日（北京时间） · 以实际版本和账号权限为准。驾驶时请勿操作手机。</p>
  </div>
}
