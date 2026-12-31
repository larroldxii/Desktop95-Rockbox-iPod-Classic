package desktop95.customizer

import android.content.ContentResolver
import android.content.ContentValues
import android.net.Uri
import android.os.Build
import java.io.ByteArrayInputStream
import java.io.File
import java.io.IOException
import java.util.zip.ZipInputStream

/** The zips made before a theme is overwritten or deleted: in Downloads, or on older phones in the app's own folder. */
class Backups(private val resolver: ContentResolver, private val folder: File?) {
    private val inDownloads = Build.VERSION.SDK_INT >= 29

    fun keep(name: String, data: ByteArray) {
        if (!inDownloads) { // the app's own folder needs no permission
            File(folder ?: throw IOException("no storage"), name).writeBytes(data)
            return
        }
        val row = ContentValues().apply {
            put("_display_name", name)
            put("mime_type", "application/zip")
            put("relative_path", "Download/Desktop95")
        }
        val uri = resolver.insert(DOWNLOADS, row) ?: throw IOException("Downloads isn't available")
        val out = resolver.openOutputStream(uri) ?: throw IOException("Downloads can't be written to")
        out.use { it.write(data) }
    }

    /** Names and themes, newest first. Android only shows the app the files it made itself since it was installed. */
    fun list(): List<Pair<String, String>> = places().keys.mapNotNull { name -> NAME.matchEntire(name)?.let { name to it.groupValues[1] } }
        .sortedByDescending { (name, theme) -> name.removePrefix(theme) }

    fun read(name: String): Map<String, ByteArray> {
        val gone = "This backup can't be found any more."
        val place = places()[name] ?: throw IOException(gone)
        val data = (resolver.openInputStream(place) ?: throw IOException(gone)).use { it.readBytes() }
        return unzip(data).ifEmpty { throw IOException("This backup is damaged.") }
    }

    private fun places(): Map<String, Uri> {
        if (!inDownloads) return folder?.listFiles().orEmpty().associate { it.name to Uri.fromFile(it) }
        val found = HashMap<String, Uri>()
        resolver.query(DOWNLOADS, arrayOf("_id", "_display_name"), "relative_path=?", arrayOf("Download/Desktop95/"), null)?.use {
            while (it.moveToNext()) found[it.getString(1) ?: continue] = Uri.withAppendedPath(DOWNLOADS, it.getString(0))
        }
        return found
    }

    companion object {
        private val DOWNLOADS = Uri.parse("content://media/external/downloads")
        /** "Theme 2026-12-24 143500.zip", or with " (1)" where Android found the name taken. */
        private val NAME = Regex("(.+) \\d{4}-\\d\\d-\\d\\d \\d{6}(?: \\(\\d+\\))?\\.zip")

        /** The files by their path in .rockbox. The editor puts them back with "save", which checks every path. */
        fun unzip(data: ByteArray): Map<String, ByteArray> {
            val files = HashMap<String, ByteArray>()
            ZipInputStream(ByteArrayInputStream(data)).use { zip ->
                while (true) {
                    val entry = zip.nextEntry ?: break
                    if (!entry.isDirectory && entry.name.startsWith(".rockbox/")) files[entry.name.removePrefix(".rockbox/")] = zip.readBytes()
                }
            }
            return files
        }
    }
}
