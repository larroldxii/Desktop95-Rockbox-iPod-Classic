package desktop95.customizer

import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.SocketTimeoutException
import java.net.URL
import java.net.UnknownHostException

/** Downloads the picture behind a link the user pasted. The same rules as in the Windows app (windows/src/link.rs). */
object Link {
    private const val LIMIT = 20 shl 20

    fun fetch(link: String): ByteArray = try {
        follow(URL(link), 5)
    } catch (e: UnknownHostException) {
        throw IOException("That website can't be found. Check the link and your internet connection.")
    } catch (e: SocketTimeoutException) {
        throw IOException("The website took too long to answer. Try again.")
    }

    // Android doesn't go from http to https by itself, so every step is taken here.
    private fun follow(url: URL, steps: Int): ByteArray {
        val web = url.openConnection() as? HttpURLConnection
            ?: throw IOException("That isn't a link to a website. It should start with https://")
        try {
            web.instanceFollowRedirects = false
            web.connectTimeout = 15000
            web.readTimeout = 15000
            web.setRequestProperty("User-Agent", "Mozilla/5.0 (compatible; Desktop95-Customizer)")
            web.setRequestProperty("Accept", "image/*,*/*;q=0.5")
            val code = web.responseCode
            val next = web.getHeaderField("Location")
            if (code in 300..399 && next != null && steps > 0) return follow(URL(url, next), steps - 1)
            if (code == 404 || code == 410) throw IOException("There is no picture at that link any more.")
            if (code != 200) throw IOException("The website refused to give the picture ($code). Save the picture and use Choose picture instead.")
            if (web.contentType.orEmpty().startsWith("text/html", ignoreCase = true))
                throw IOException("That link opens a web page, not a picture. Copy the address of the picture itself.")
            return web.inputStream.use { from ->
                val out = ByteArrayOutputStream()
                val part = ByteArray(65536)
                while (true) {
                    val n = from.read(part)
                    if (n < 0) break
                    out.write(part, 0, n)
                    if (out.size() > LIMIT) throw IOException("That picture is too big. The limit is 20 MB.")
                }
                out.toByteArray()
            }
        } finally {
            web.disconnect()
        }
    }
}
