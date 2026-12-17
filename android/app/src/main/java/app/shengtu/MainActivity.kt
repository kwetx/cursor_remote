package app.shengtu

import android.Manifest
import android.app.ActivityManager
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import java.util.Locale

class MainActivity : AppCompatActivity() {
    private lateinit var status: TextView
    private lateinit var transcript: EditText
    private lateinit var reply: EditText
    private lateinit var listenButton: Button
    private lateinit var speakButton: Button
    private lateinit var armButton: Button
    private var recognizer: SpeechRecognizer? = null
    private var speaker: android.speech.tts.TextToSpeech? = null
    private var prefix = ""
    private var listening = false
    private var speaking = false
    private var afterMic = ""
    private var arming = false
    private var askedNotifications = false

    private val armStatus = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val text = intent?.getStringExtra(ArmSignals.EXTRA).orEmpty()
            if (text.isNotBlank()) setStatus(text)
        }
    }

    private val requestMic = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (!granted) {
            setStatus("需要麦克风权限才能听写。")
            return@registerForActivityResult
        }
        if (afterMic == "arm") continueArm() else startListening()
    }

    private val requestNotifications = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { continueArm() }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        status = findViewById(R.id.status)
        transcript = findViewById(R.id.transcript)
        reply = findViewById(R.id.reply)
        listenButton = findViewById(R.id.listen)
        speakButton = findViewById(R.id.speak)
        armButton = findViewById(R.id.arm)
        listenButton.setOnClickListener {
            if (listening) recognizer?.stopListening() else beginListening()
        }
        armButton.setOnClickListener {
            if (arming || commandServiceRunning()) {
                arming = false
                stopService(Intent(this, VoiceCommandService::class.java))
            } else {
                beginArm()
            }
            refreshArmButton()
        }
        findViewById<Button>(R.id.copy).setOnClickListener { copy(currentText()) }
        findViewById<Button>(R.id.share).setOnClickListener { share(currentText()) }
        speakButton.setOnClickListener { toggleSpeech() }
        speaker = android.speech.tts.TextToSpeech(this) { result ->
            if (result == android.speech.tts.TextToSpeech.SUCCESS) {
                speaker?.language = Locale.SIMPLIFIED_CHINESE
            }
        }
    }

    override fun onStart() {
        super.onStart()
        ContextCompat.registerReceiver(
            this,
            armStatus,
            IntentFilter(ArmSignals.ACTION),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )
        refreshArmButton()
    }

    override fun onStop() {
        unregisterReceiver(armStatus)
        super.onStop()
    }

    private fun beginArm() {
        if (!accessibilityEnabled()) {
            setStatus("先在系统设置的无障碍里打开声途，再回到这里点一次。")
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            return
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            afterMic = "arm"
            requestMic.launch(Manifest.permission.RECORD_AUDIO)
            return
        }
        continueArm()
    }

    private fun continueArm() {
        if (Build.VERSION.SDK_INT >= 33 &&
            !askedNotifications &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            askedNotifications = true
            requestNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
            return
        }
        recognizer?.stopListening()
        listening = false
        listenButton.text = if (transcript.text.isNullOrBlank()) "开始说话" else "继续说"
        arming = true
        ContextCompat.startForegroundService(this, Intent(this, VoiceCommandService::class.java))
        setStatus("正在听「发送」。切到豆包或 WorkBuddy，文字留在输入框里再说。")
        refreshArmButton()
    }

    private fun accessibilityEnabled(): Boolean {
        val enabled = Settings.Secure.getString(contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES)
            ?: return false
        return enabled.contains("$packageName/${SendAccessibilityService::class.java.name}")
    }

    private fun commandServiceRunning(): Boolean {
        val manager = getSystemService(ActivityManager::class.java)
        @Suppress("DEPRECATION")
        return manager.getRunningServices(Int.MAX_VALUE)
            .any { it.service.className == VoiceCommandService::class.java.name }
    }

    private fun refreshArmButton() {
        armButton.text = if (arming || commandServiceRunning()) "停止监听发送" else "听我说发送"
    }

    private fun beginListening() {
        if (commandServiceRunning()) {
            arming = false
            stopService(Intent(this, VoiceCommandService::class.java))
            refreshArmButton()
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            setStatus("这台手机没有可用的语音识别服务。")
            return
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            == PackageManager.PERMISSION_GRANTED
        ) startListening() else {
            afterMic = ""
            requestMic.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    private fun startListening() {
        prefix = transcript.text.toString().trim().let { if (it.isEmpty()) "" else "$it\n" }
        listening = true
        listenButton.text = "说完"
        setStatus("正在听…")
        val engine = recognizer ?: SpeechRecognizer.createSpeechRecognizer(this).also {
            it.setRecognitionListener(listener)
            recognizer = it
        }
        engine.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "zh-CN")
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
        })
    }

    private val listener = object : RecognitionListener {
        override fun onReadyForSpeech(params: Bundle?) = setStatus("请说话")
        override fun onBeginningOfSpeech() = Unit
        override fun onRmsChanged(rmsdB: Float) = Unit
        override fun onBufferReceived(buffer: ByteArray?) = Unit
        override fun onEndOfSpeech() = setStatus("正在确认文字…")
        override fun onPartialResults(partial: Bundle?) = show(textFrom(partial), copy = false)
        override fun onResults(results: Bundle?) {
            val text = textFrom(results)
            if (text.isBlank()) finishListening("没有听清，请再说一次。")
            else {
                show(text, true)
                finishListening("已复制。打开豆包后长按输入框，选择粘贴。")
            }
        }
        override fun onError(error: Int) {
            val message = when (error) {
                SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "需要麦克风权限才能听写。"
                SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT ->
                    "语音识别连不上，请检查网络后重试。"
                SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "没有听清，请再说一次。"
                SpeechRecognizer.ERROR_AUDIO -> "麦克风不可用。"
                else -> "识别中断，请重试。"
            }
            finishListening(message)
        }
        override fun onEvent(eventType: Int, params: Bundle?) = Unit
    }

    private fun textFrom(bundle: Bundle?): String {
        return bundle?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
    }

    private fun show(text: String, copy: Boolean) {
        if (text.isBlank()) return
        val full = prefix + text.trim()
        transcript.setText(full)
        transcript.setSelection(full.length)
        if (copy) copy(full)
    }

    private fun finishListening(message: String) {
        listening = false
        listenButton.text = if (transcript.text.isNullOrBlank()) "开始说话" else "继续说"
        setStatus(message)
    }

    private fun currentText(): String = transcript.text.toString().trim()

    private fun copy(text: String) {
        if (text.isBlank()) {
            setStatus("还没有可复制的文字。")
            return
        }
        val clipboard = getSystemService(ClipboardManager::class.java)
        clipboard.setPrimaryClip(ClipData.newPlainText("声途", text))
        setStatus("已复制。打开豆包后长按输入框，选择粘贴。")
    }

    private fun share(text: String) {
        if (text.isBlank()) {
            setStatus("还没有可分享的文字。")
            return
        }
        startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, text)
        }, "分享到"))
    }

    private fun toggleSpeech() {
        val engine = speaker
        if (speaking) {
            engine?.stop()
            resetSpeech()
            return
        }
        val text = reply.text.toString().trim()
        if (text.isBlank() || engine == null) {
            setStatus("先把回复粘贴到下面。")
            return
        }
        speaking = true
        speakButton.text = "停止朗读"
        engine.setOnUtteranceProgressListener(object : android.speech.tts.UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) = Unit
            override fun onDone(utteranceId: String?) = runOnUiThread { resetSpeech() }
            override fun onError(utteranceId: String?) = runOnUiThread {
                resetSpeech()
                setStatus("朗读失败，请检查系统中文语音。")
            }
        })
        engine.speak(text, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "reply")
    }

    private fun resetSpeech() {
        speaking = false
        speakButton.text = "朗读回复"
    }

    private fun setStatus(text: String) {
        runOnUiThread { status.text = text }
    }

    override fun onDestroy() {
        recognizer?.destroy()
        speaker?.shutdown()
        super.onDestroy()
    }
}
