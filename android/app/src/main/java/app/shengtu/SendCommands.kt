package app.shengtu

object SendCommands {
    private val command = Regex(
        "^(请|帮我|帮忙)?(你)?(点|点击|按|按下)?(一下)?发送(吧|一下|出去|消息|这条消息)?$"
    )

    fun isSend(raw: String): Boolean {
        val text = raw.trim()
            .replace(Regex("\\s+"), "")
            .replace(Regex("[。．.，,！!？?、]"), "")
        return text == "发出去" || text == "帮我发出去" || command.matches(text)
    }
}
