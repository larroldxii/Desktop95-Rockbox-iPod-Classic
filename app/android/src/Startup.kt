package desktop95.customizer

import java.io.IOException

/**
 * The picture Rockbox shows while it starts, inside its program file. The editor swaps the picture; this makes sure that
 * nothing else can change, and keeps a copy of the original. The same rules as in the Windows app (windows/src/startup.rs).
 */
class Startup(private val store: Store) {
    fun now(): ByteArray {
        if (!store.has(PROGRAM)) throw IOException("Rockbox's program file, rockbox.ipod, isn't on this iPod.")
        val data = store.read(PROGRAM)
        if (!sound(data)) throw IOException("Rockbox's program file on this iPod is damaged or not for an iPod. Install Rockbox again first.")
        return data
    }

    fun kept(): ByteArray? = if (store.has(ORIGINAL)) store.read(ORIGINAL) else null

    fun write(data: ByteArray) {
        val now = now()
        if (!sound(data) || !sameProgram(now, data)) throw IOException("The changed program file didn't pass the check, so nothing was changed.")
        // A copy from another Rockbox version is of no use any more.
        if (kept()?.let { sound(it) && sameProgram(it, now) } != true) checkedWrite(ORIGINAL, now)
        // Complete and checked before it takes the old one's place, so a pulled cable can't leave half a program.
        checkedWrite(FRESH, data)
        store.replace(PROGRAM, FRESH)
    }

    private fun checkedWrite(path: String, data: ByteArray) {
        store.write(path, data)
        if (!store.read(path).contentEquals(data)) throw IOException("The iPod didn't store the file correctly, so Rockbox was left as it was.")
    }

    companion object {
        const val PROGRAM = "rockbox.ipod"
        const val ORIGINAL = "Desktop95-startup-original.ipod"
        private const val FRESH = "rockbox-new.ipod"
        private const val PICTURE = 320 * 98 * 2
        private const val HEADER = 8 // a 4-byte checksum and a 4-letter model name

        /** The same check the iPod's bootloader makes, for the iPod Classic (ip6g) and the 5th gen iPod (ipvd). */
        private fun sound(data: ByteArray): Boolean {
            if (data.size < HEADER) return false
            var sum = when (String(data, 4, 4, Charsets.ISO_8859_1)) {
                "ip6g" -> 71
                "ipvd" -> 5
                else -> return false
            }
            for (i in HEADER until data.size) sum += data[i].toInt() and 255
            return (0..3).all { data[it] == (sum ushr (24 - 8 * it)).toByte() }
        }

        /** Whether two program files are the same apart from one picture. */
        private fun sameProgram(a: ByteArray, b: ByteArray): Boolean {
            if (a.size != b.size || (4 until HEADER).any { a[it] != b[it] }) return false
            var first = HEADER
            while (first < a.size && a[first] == b[first]) first++
            var last = a.size - 1
            while (last > first && a[last] == b[last]) last--
            return last - first < PICTURE
        }
    }
}
