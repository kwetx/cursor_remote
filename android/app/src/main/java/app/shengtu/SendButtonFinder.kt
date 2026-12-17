package app.shengtu

data class Bounds(val left: Int, val top: Int, val right: Int, val bottom: Int) {
    val width: Int get() = right - left
    val height: Int get() = bottom - top
    val centerX: Int get() = (left + right) / 2
    val centerY: Int get() = (top + bottom) / 2
}

data class ScreenControl(
    val text: String,
    val description: String,
    val viewId: String,
    val className: String,
    val clickable: Boolean,
    val editable: Boolean,
    val enabled: Boolean,
    val bounds: Bounds
)

object SendButtonFinder {
    fun choose(controls: List<ScreenControl>, screenWidth: Int, screenHeight: Int): Int? {
        if (screenWidth <= 0 || screenHeight <= 0) return null
        val scored = controls.mapIndexedNotNull { index, control ->
            score(control, screenWidth, screenHeight)?.let { index to it }
        }
        val best = scored.maxByOrNull { it.second }
        if (best != null && best.second >= 80) {
            val rivals = scored.count { it.second >= best.second - 10 && it.first != best.first }
            if (rivals == 0) return best.first
            return null
        }
        return fallback(controls, screenHeight)
    }

    private fun score(control: ScreenControl, screenWidth: Int, screenHeight: Int): Int? {
        if (!control.enabled || control.editable || control.bounds.width <= 0) return null
        if (control.bounds.width > screenWidth * 0.6 || control.bounds.height > screenHeight * 0.25) return null
        val label = listOf(control.text, control.description).joinToString(" ")
        if (blocked(label, control.viewId)) return null
        var score = keywordScore(control.text, control.description, control.viewId)
        if (score == 0) return null
        if (control.clickable) score += 30
        if (control.bounds.centerY > screenHeight * 0.65) score += 25
        if (control.bounds.centerX > screenWidth * 0.55) score += 15
        if (control.bounds.width in 24..320 && control.bounds.height in 24..220) score += 10
        if (control.className.contains("Button") || control.className.contains("ImageView")) score += 10
        return score
    }

    private fun keywordScore(text: String, description: String, viewId: String): Int {
        val compact = listOf(text, description).joinToString("").replace(Regex("\\s+"), "")
        val id = viewId.lowercase()
        var score = 0
        if (compact == "发送" || compact.equals("send", true) || compact == "送出") score += 100
        else if (compact.contains("发送") && compact.length <= 6) score += 70
        if (id.contains("send") || id.contains("submit")) score += 80
        return score
    }

    private fun blocked(label: String, viewId: String): Boolean {
        val haystack = (label + " " + viewId).lowercase()
        val words = listOf("语音", "麦克风", "拍照", "拍摄", "相册", "更多", "加号", "表情", "附件", "取消", "返回", "voice", "mic", "camera", "emoji", "plus")
        return words.any { haystack.contains(it) }
    }

    private fun fallback(controls: List<ScreenControl>, screenHeight: Int): Int? {
        val fields = controls.filter {
            it.editable && it.text.isNotBlank() && it.bounds.centerY > screenHeight * 0.55
        }
        val candidates = fields.flatMap { field ->
            controls.mapIndexedNotNull { index, control ->
                if (!control.enabled || control.editable || !control.clickable) return@mapIndexedNotNull null
                if (control.bounds.width !in 24..280 || control.bounds.height !in 24..220) return@mapIndexedNotNull null
                if (blocked(control.text + control.description, control.viewId)) return@mapIndexedNotNull null
                if (keywordScore(control.text, control.description, control.viewId) > 0) return@mapIndexedNotNull null
                val beside = control.bounds.centerX > field.bounds.right - 8 &&
                    control.bounds.centerX - field.bounds.right < 320 &&
                    control.bounds.centerY in (field.bounds.top - 40)..(field.bounds.bottom + 40)
                if (beside) index else null
            }
        }.distinct()
        return candidates.singleOrNull()
    }
}
