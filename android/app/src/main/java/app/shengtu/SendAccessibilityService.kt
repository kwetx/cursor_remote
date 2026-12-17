package app.shengtu

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import android.graphics.Rect
import android.view.accessibility.AccessibilityNodeInfo

class SendAccessibilityService : AccessibilityService() {
    override fun onServiceConnected() {
        instance = this
    }

    override fun onAccessibilityEvent(event: android.view.accessibility.AccessibilityEvent?) = Unit

    override fun onInterrupt() = Unit

    override fun onDestroy() {
        if (instance === this) instance = null
        super.onDestroy()
    }

    fun performSend(): String {
        return try {
            performSendInner()
        } catch (_: RuntimeException) {
            "读取画面时中断了，请再说一次「发送」。"
        }
    }

    private fun performSendInner(): String {
        val root = rootInActiveWindow ?: return "读不到当前屏幕。请让豆包或 WorkBuddy 停在前台。"
        if (root.packageName?.toString() == packageName) {
            return "声途还在前台。切到豆包或 WorkBuddy，文字留在输入框里，再说「发送」。"
        }
        val controls = mutableListOf<ScreenControl>()
        val nodes = mutableListOf<AccessibilityNodeInfo>()
        flatten(root, controls, nodes)
        val metrics = resources.displayMetrics
        val index = SendButtonFinder.choose(controls, metrics.widthPixels, metrics.heightPixels)
            ?: return "没有确定发送按钮，所以没有点击。"
        val node = nodes[index]
        if (click(node, metrics.widthPixels)) return "已点击发送。"
        return if (gesture(controls[index].bounds)) "已点击发送按钮的位置。" else "找到了发送按钮，但没有点中。"
    }

    private fun flatten(
        node: AccessibilityNodeInfo,
        controls: MutableList<ScreenControl>,
        nodes: MutableList<AccessibilityNodeInfo>
    ) {
        val bounds = Rect()
        node.getBoundsInScreen(bounds)
        controls += ScreenControl(
            text = node.text?.toString().orEmpty(),
            description = node.contentDescription?.toString().orEmpty(),
            viewId = node.viewIdResourceName.orEmpty(),
            className = node.className?.toString().orEmpty(),
            clickable = node.isClickable,
            editable = node.isEditable,
            enabled = node.isEnabled,
            bounds = Bounds(bounds.left, bounds.top, bounds.right, bounds.bottom)
        )
        nodes += node
        for (i in 0 until node.childCount) {
            val child = node.getChild(i) ?: continue
            flatten(child, controls, nodes)
        }
    }

    private fun click(node: AccessibilityNodeInfo, screenWidth: Int): Boolean {
        var current: AccessibilityNodeInfo? = node
        var depth = 0
        while (current != null && depth < 4) {
            val bounds = Rect()
            current.getBoundsInScreen(bounds)
            if (current.isClickable && current.isEnabled && bounds.width() <= screenWidth * 0.7) {
                return current.performAction(AccessibilityNodeInfo.ACTION_CLICK)
            }
            current = current.parent
            depth++
        }
        return false
    }

    private fun gesture(bounds: Bounds): Boolean {
        val path = Path().apply { moveTo(bounds.centerX.toFloat(), bounds.centerY.toFloat()) }
        val stroke = GestureDescription.StrokeDescription(path, 0, 60)
        return dispatchGesture(GestureDescription.Builder().addStroke(stroke).build(), null, null)
    }

    companion object {
        @Volatile
        var instance: SendAccessibilityService? = null
    }
}
