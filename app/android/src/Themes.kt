package desktop95.customizer

import java.io.ByteArrayOutputStream
import java.io.IOException
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

/** The iPod's .rockbox folder. Paths are relative to it and use '/'. */
interface Store {
    /** File names in a folder, empty if there is no such folder. */
    fun list(dir: String): List<String>
    fun has(path: String): Boolean
    fun read(path: String): ByteArray
    fun write(path: String, data: ByteArray)
    /** Deletes a file, or a folder that is empty. */
    fun delete(path: String)
    /** Puts one file in the place of another in the same folder. */
    fun replace(old: String, fresh: String)
}

/** The theme rules, the same as in the Windows app (windows/src/store.rs). */
class Themes(private val store: Store) {
    /** Every theme name in use, whoever made it. */
    fun all(): List<String> =
        (store.list("themes") + store.list("wps")).filterNot { it.startsWith(".") }.map { it.replace(THEME_FILE, "") }.toSortedSet().toList()

    /** Themes made from Desktop95. Only those can be opened or overwritten. */
    fun ours(): List<String> =
        store.list("themes").filter { it.endsWith(".cfg", ignoreCase = true) }.map { it.dropLast(4) }.filter(::isOurs).sorted()

    fun exists(theme: String) = all().any { it.equals(theme, ignoreCase = true) }

    fun read(theme: String): Map<String, ByteArray> {
        requireOurs(theme)
        val pictures = store.list("wps/$theme").filter(PICTURE::matches)
        return mapOf("sbs" to store.read("wps/$theme.sbs")) + pictures.associate { it.removeSuffix(".bmp") to store.read("wps/$theme/$it") }
    }

    /** The one the iPod had on when it was last switched off or connected. */
    fun used(): String? =
        if (!store.has("config.cfg")) null
        else Regex("(?m)^sbs:\\s*/\\.rockbox/wps/(.+)\\.sbs\\s*$").find(String(store.read("config.cfg"), Charsets.UTF_8))?.groupValues?.get(1)

    /** Copies a theme to a name that isn't in use yet. */
    fun copy(from: String, to: String) {
        requireOurs(from)
        if (!NAME.matches(to)) throw IOException("That theme name can't be used.")
        if (exists(to)) throw IOException("There is already a theme with that name on this iPod.")
        val cfg = String(store.read("themes/$from.cfg"), Charsets.UTF_8).replace("/.rockbox/wps/$from.", "/.rockbox/wps/$to.")
        if (listOf("sbs", "wps").any { "/.rockbox/wps/$to.$it" !in cfg })
            throw IOException("This theme's settings file was changed by hand, so the app can't copy or rename it. Open it and save it as a new theme.")
        try {
            for (path in files(from)) store.write(path.replaceFirst("wps/$from", "wps/$to"), store.read(path))
            // Last, so a half-copied theme never shows up in the iPod's list.
            store.write("themes/$to.cfg", cfg.toByteArray())
        } catch (e: IOException) {
            remove(to)
            throw e
        }
    }

    /** The old name goes only when everything is there under the new one. */
    fun rename(from: String, to: String) {
        copy(from, to)
        remove(from)
    }

    /** The caller keeps a backup first. */
    fun delete(theme: String) {
        requireOurs(theme)
        remove(theme)
    }

    private fun remove(theme: String) {
        for (path in listOf("themes/$theme.cfg") + files(theme)) if (store.has(path)) store.delete(path)
        if (store.has("wps/$theme") && store.list("wps/$theme").isEmpty()) store.delete("wps/$theme")
    }

    /** A theme's skins and pictures, without its .cfg. */
    private fun files(theme: String) = listOf("wps/$theme.sbs", "wps/$theme.wps") + store.list("wps/$theme").map { "wps/$theme/$it" }

    /** The theme as a zip that can be unpacked onto the iPod again. */
    fun backup(theme: String): ByteArray {
        requireOurs(theme)
        val out = ByteArrayOutputStream()
        ZipOutputStream(out).use { zip ->
            for (path in listOf("themes/$theme.cfg") + files(theme)) {
                zip.putNextEntry(ZipEntry(".rockbox/$path"))
                zip.write(store.read(path))
                zip.closeEntry()
            }
        }
        return out.toByteArray()
    }

    /** The .cfg goes last, so a half-copied theme never shows up in the iPod's list. */
    fun save(theme: String, files: Map<String, ByteArray>) {
        check(theme, files.keys)
        for ((path, data) in files.toList().sortedBy { it.first == "themes/$theme.cfg" }) store.write(path, data)
    }

    private fun isOurs(theme: String) =
        NAME.matches(theme) && listOf("$theme.sbs", "$theme.wps", "$theme/icon-files.bmp", "$theme/wallpaper.bmp").all { store.has("wps/$it") }

    private fun requireOurs(theme: String) {
        if (!isOurs(theme)) throw IOException("This theme wasn't made from Desktop95, so the app leaves it alone.")
    }

    companion object {
        val NAME = Regex("[A-Za-z0-9][A-Za-z0-9 _-]{0,40}")
        private val THEME_FILE = Regex("\\.(cfg|wps|sbs)$", RegexOption.IGNORE_CASE)
        private val PICTURE = Regex("(color-)?(icon-[a-z0-9-]+|wallpaper)\\.bmp")
        private val SKIN_PICTURE = Regex("[a-z0-9-]+\\.bmp|(popups|menu)\\.d95")
        private val SHARED = Regex("fonts/[A-Za-z0-9-]+\\.fnt|docs/Desktop95-[a-z-]+\\.txt")

        /** Only the files of this one theme, its font and its notes may be written. */
        fun check(theme: String, paths: Collection<String>) {
            if (!NAME.matches(theme)) throw IOException("That theme name can't be used.")
            val own = setOf("themes/$theme.cfg", "wps/$theme.sbs", "wps/$theme.wps")
            val pictures = "wps/$theme/"
            for (path in paths) {
                val ok = path in own || SHARED.matches(path) || (path.startsWith(pictures) && SKIN_PICTURE.matches(path.removePrefix(pictures)))
                if (!ok) throw IOException("Unexpected file in the theme: $path")
            }
        }
    }
}
