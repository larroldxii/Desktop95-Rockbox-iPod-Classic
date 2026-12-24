package desktop95.customizer

import java.io.File
import java.io.IOException
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** Designs kept in the app, one file each. The same format as in the Windows app (windows/src/presets.rs). */
class Presets(private val folder: File) {
    private fun file(name: String): File {
        if (!Themes.NAME.matches(name)) throw IOException("That preset name can't be used.")
        return File(folder, "$name.json")
    }

    fun list(): JSONArray {
        val names = folder.list().orEmpty().filter { it.endsWith(".json") }.map { it.removeSuffix(".json") }
        val out = JSONArray()
        for (name in names.sortedBy { it.lowercase() }) {
            val thumb = try {
                read(name).optString("thumb")
            } catch (e: IOException) {
                ""
            }
            out.put(JSONObject().put("name", name).put("thumb", thumb))
        }
        return out
    }

    fun read(name: String): JSONObject = try {
        JSONObject(file(name).readText())
    } catch (e: JSONException) {
        throw IOException("This preset is damaged.")
    }

    /** Written next to the old one first, so a full phone can't destroy a preset that was fine. */
    fun keep(name: String, preset: JSONObject) {
        val path = file(name)
        folder.mkdirs()
        val fresh = File(folder, "$name.tmp")
        fresh.writeText(preset.toString())
        if (!fresh.renameTo(path)) throw IOException("The preset couldn't be saved.")
    }

    fun delete(name: String) {
        if (!file(name).delete()) throw IOException("This preset can't be found any more.")
    }
}
