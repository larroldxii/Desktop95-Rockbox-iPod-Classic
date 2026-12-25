package desktop95.customizer

import java.io.IOException

/**
 * The picture Rockbox shows while it starts, inside its program file. The editor swaps the picture; this makes sure that
 * nothing else can change, and keeps a copy of the original. The same rules as in the Windows app (windows/src/startup.rs).
 *
 * Rockbox's own picture is a strip. For one that fills the screen, the app brings its own builds of Rockbox 4.0, which take
 * the place of the program file as a whole. [builds] returns the one for a model name.
 */
class Startup(private val store: Store, private val builds: (String) -> ByteArray) {
    fun now(): ByteArray {
        if (!store.has(PROGRAM)) throw IOException("Rockbox's program file, rockbox.ipod, isn't on this iPod.")
        val data = store.read(PROGRAM)
        if (!sound(data)) throw IOException("Rockbox's program file on this iPod is damaged or not for an iPod. Install Rockbox again first.")
        return data
    }

    fun full(program: ByteArray): ByteArray = builds(model(program))

    fun kept(): ByteArray? = if (store.has(ORIGINAL)) store.read(ORIGINAL) else null

    fun write(data: ByteArray) {
        val now = now()
        val kept = kept()?.takeIf { sound(it) }
        val full = full(now)
        val wasFull = find(now, OURS) >= 0
        val toFull = isFullBuild(full, data)
        val known = when {
            toFull -> true
            wasFull -> kept != null && sameProgram(kept, data, STRIP)
            else -> sameProgram(now, data, STRIP)
        }
        if (!sound(data) || !known) throw IOException("The changed program file didn't pass the check, so nothing was changed.")
        if (toFull && !wasFull && !rightVersion())
            throw IOException("A full-screen picture needs Rockbox 4.0, and this iPod has another version. Update Rockbox first, or choose Strip.")
        // A copy from another Rockbox version is of no use any more. The app's own build never counts as an original.
        if (!wasFull && (kept == null || !sameProgram(kept, now, STRIP))) checkedWrite(ORIGINAL, now)
        // Complete and checked before it takes the old one's place, so a pulled cable can't leave half a program.
        checkedWrite(FRESH, data)
        store.replace(PROGRAM, FRESH)
    }

    /** Whether the Rockbox on the iPod is the version that the full-screen builds fit. */
    private fun rightVersion(): Boolean =
        store.has(INFO) && Regex("(?m)^Version:\\s*v?4\\.0(?![0-9.])").containsMatchIn(String(store.read(INFO), Charsets.UTF_8))

    private fun checkedWrite(path: String, data: ByteArray) {
        store.write(path, data)
        if (!store.read(path).contentEquals(data)) throw IOException("The iPod didn't store the file correctly, so Rockbox was left as it was.")
    }

    companion object {
        /** For the setup check: "good", "missing" or "damaged", and whether it is the app's own build. */
        fun state(store: Store): Pair<String, Boolean> {
            if (!store.has(PROGRAM)) return Pair("missing", false)
            val data = store.read(PROGRAM)
            return if (sound(data)) Pair("good", find(data, OURS) >= 0) else Pair("damaged", false)
        }

        const val PROGRAM = "rockbox.ipod"
        const val ORIGINAL = "Desktop95-startup-original.ipod"
        private const val FRESH = "rockbox-new.ipod"
        private const val INFO = "rockbox-info.txt"
        private const val STRIP = 320 * 98 * 2 // two bytes for each pixel
        private const val SCREEN = 320 * 240 * 2
        private const val HEADER = 8 // a 4-byte checksum and a 4-letter model name

        private fun model(data: ByteArray) = String(data, 4, 4, Charsets.ISO_8859_1)

        /** The same check the iPod's bootloader makes, for the iPod Classic (ip6g) and the 5th gen iPod (ipvd). */
        private fun sound(data: ByteArray): Boolean {
            if (data.size < HEADER) return false
            var sum = when (model(data)) {
                "ip6g" -> 71
                "ipvd" -> 5
                else -> return false
            }
            for (i in HEADER until data.size) sum += data[i].toInt() and 255
            return (0..3).all { data[it] == (sum ushr (24 - 8 * it)).toByte() }
        }

        /** The version text of the app's own builds, older ones included. */
        private val OURS = "4.0-Desktop95".toByteArray()

        /** What comes before the 16 bytes that say where the startup picture's progress bar goes. */
        private val BAR = "Desktop95 bar 1\u0000".toByteArray()
        /** What comes before the 144 bytes with the notes of the startup sound. */
        private val SOUND = "Desktop95 snd 1\u0000".toByteArray()

        private fun find(data: ByteArray, text: ByteArray): Int =
            (0..data.size - text.size).firstOrNull { at -> text.indices.all { data[at + it] == text[it] } } ?: -1

        /** Whether [data] is the full-screen build, apart from its picture, the place of its progress bar and its sound. */
        private fun isFullBuild(full: ByteArray, data: ByteArray): Boolean {
            fun blank(program: ByteArray) = program.copyOf().also {
                for ((text, size) in listOf(BAR to 16, SOUND to 144)) {
                    val at = find(it, text)
                    if (at >= 0) it.fill(0, at + text.size, at + text.size + size)
                }
            }
            return full.size == data.size && sameProgram(blank(full), blank(data), SCREEN)
        }

        /** Whether two program files are the same apart from one picture. */
        private fun sameProgram(a: ByteArray, b: ByteArray, picture: Int): Boolean {
            if (a.size != b.size || (4 until HEADER).any { a[it] != b[it] }) return false
            var first = HEADER
            while (first < a.size && a[first] == b[first]) first++
            var last = a.size - 1
            while (last > first && a[last] == b[last]) last--
            return last - first < picture
        }
    }
}
