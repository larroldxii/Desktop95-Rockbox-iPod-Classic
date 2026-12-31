package desktop95.customizer

import android.content.ContentResolver
import android.content.Context
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject

/** What the setup check needs to know about the iPod, the same as in the Windows app (windows/src/check.rs). It only reads. */
object Check {
    /** Pages the editor may open, by name, so nothing else can be opened from it. */
    val LINKS = mapOf(
        "rockbox" to "https://www.rockbox.org/wiki/RockboxUtility.html",
        "fat32" to "https://www.rockbox.org/wiki/IpodConversionToFAT32.html",
        "help" to "https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic#how-to",
    )

    /** Rockbox writes these files itself, so they show that it has run. */
    private val WRITTEN = listOf("playername.txt", "config.cfg", ".resume.cfg", ".playlist_control")

    /** [tree] is the folder chosen last, or null. */
    fun run(context: Context, resolver: ContentResolver, tree: Uri?): JSONObject {
        val ipod = tree?.let { ipod(context, resolver, it) }
        val drives = drives(context)
        return JSONObject()
            .put("ipods", JSONArray().apply { ipod?.let { put(it) } })
            .put("unreadable", "unmountable" in drives)
            .put("waiting", ipod == null && ("mounted" in drives || "mounted_ro" in drives))
    }

    private fun ipod(context: Context, resolver: ContentResolver, tree: Uri): JSONObject? =
        try {
            val store = SafStore(resolver, tree, anyFolder = true)
            if (!store.isThere) null
            else look(context, store.takeIf { it.hasRockbox }).put("id", tree.toString()).put("label", store.label).put("format", "").put("read_only", false)
        } catch (e: Exception) { // unplugged, or Android no longer allows access to it
            null
        }

    /** [store] is null if there is no Rockbox. */
    private fun look(context: Context, store: Store?): JSONObject {
        val info = if (store != null && store.has("rockbox-info.txt")) String(store.read("rockbox-info.txt"), Charsets.UTF_8) else ""
        fun value(name: String) = info.lineSequence().firstOrNull { it.startsWith(name) }?.substring(name.length)?.trim() ?: ""
        val (program, full) = if (store == null) Pair("", false) else Startup.state(store)
        return JSONObject().put("rockbox", store != null).put("target", value("Target:")).put("version", value("Version:"))
            .put("program", program).put("full", full)
            .put("fits", store != null && Startup(store) { name -> context.assets.open("startup/$name").use { it.readBytes() } }.fits()).put("started", store != null && WRITTEN.any { store.has(it) })
    }

    /** What state each removable drive is in. By name, because the calls are newer than the SDK used here. */
    private fun drives(context: Context): List<String> =
        try {
            val manager = context.getSystemService(Context.STORAGE_SERVICE)
            val volumes = manager.javaClass.getMethod("getStorageVolumes").invoke(manager) as List<*>
            volumes.filterNotNull().filter { it.javaClass.getMethod("isRemovable").invoke(it) == true }
                .map { it.javaClass.getMethod("getState").invoke(it) as String }
        } catch (e: Exception) {
            emptyList()
        }
}
