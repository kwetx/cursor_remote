package app.shengtu

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SendButtonFinderTest {
    @Test
    fun choosesLabeledSendButton() {
        val controls = listOf(
            control("今天路况怎么样", editable = true, bounds = Bounds(40, 1500, 800, 1620)),
            control("发送", clickable = true, bounds = Bounds(840, 1500, 980, 1640), className = "android.widget.ImageButton")
        )
        assertEquals(1, SendButtonFinder.choose(controls, 1080, 1920))
    }

    @Test
    fun ignoresSendInsideTheMessage() {
        val controls = listOf(
            control("请帮我发送这封邮件", editable = true, bounds = Bounds(40, 1500, 800, 1620)),
            control("发送", clickable = true, bounds = Bounds(840, 1500, 980, 1640))
        )
        assertEquals(1, SendButtonFinder.choose(controls, 1080, 1920))
    }

    @Test
    fun usesTheButtonBesideAFilledInputWhenItHasNoLabel() {
        val controls = listOf(
            control("到公司要多久", editable = true, bounds = Bounds(120, 1500, 820, 1640)),
            control("", clickable = true, bounds = Bounds(860, 1510, 1000, 1650), className = "android.widget.ImageButton")
        )
        assertEquals(1, SendButtonFinder.choose(controls, 1080, 1920))
    }

    @Test
    fun doesNotGuessWhenTwoUnlabeledButtonsSitByTheInput() {
        val controls = listOf(
            control("到公司要多久", editable = true, bounds = Bounds(40, 1500, 700, 1640)),
            control("", clickable = true, bounds = Bounds(740, 1510, 860, 1650)),
            control("", clickable = true, bounds = Bounds(880, 1510, 1000, 1650))
        )
        assertNull(SendButtonFinder.choose(controls, 1080, 1920))
    }

    @Test
    fun recognizesTheSpokenCommand() {
        assertTrue(SendCommands.isSend("发送"))
        assertTrue(SendCommands.isSend("帮我发送。"))
        assertFalse(SendCommands.isSend("请帮我发送这封邮件"))
    }

    private fun control(
        text: String,
        clickable: Boolean = false,
        editable: Boolean = false,
        bounds: Bounds,
        className: String = "android.widget.TextView",
        description: String = "",
        viewId: String = ""
    ) = ScreenControl(text, description, viewId, className, clickable, editable, true, bounds)
}
