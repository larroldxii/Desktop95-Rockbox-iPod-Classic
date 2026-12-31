package desktop95.customizer

import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Base64
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import java.io.File
import java.io.IOException
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.Executors
import org.json.JSONArray
import org.json.JSONObject

/** Shows the shared editor (assets/, same files as the Windows app) and gives it access to the iPod's folder. */
class MainActivity : Activity() {
    private val worker = Executors.newSingleThreadExecutor()
    private lateinit var web: WebView
    private fun presets(q: JSONObject) = Presets(File(filesDir, when (q.optString("kind")) {
        "packs" -> "packs"
        "draft" -> "draft"
        else -> "presets"
    }))
    private var picture: ValueCallback<Array<Uri>>? = null
    @Volatile private var folderCall = 0
    /** The folder chosen last, also when there is no Rockbox in it. */
    @Volatile private var chosen: Uri? = null
    @Volatile private var zipCall = 0
    @Volatile private var zipData: ByteArray? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        web = WebView(this)
        web.setBackgroundColor(getColor(R.color.page))
        val dark = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
        if (!dark) web.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or LIGHT_NAVIGATION_BAR
        web.settings.javaScriptEnabled = true
        web.settings.allowFileAccess = true // the editor itself is file:///android_asset/
        web.settings.textZoom = 100
        web.addJavascriptInterface(this, "Android")
        web.setWebViewClient(object : WebViewClient() {
            // Nothing in the editor leads anywhere else.
            @Deprecated("Newer Android versions still call this one")
            override fun shouldOverrideUrlLoading(view: WebView, url: String) = true
        })
        web.setWebChromeClient(object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, answer: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                picture?.onReceiveValue(null)
                picture = answer
                // Android has no name for the type of a design file, so then the picker shows everything.
                val kind = if (params.acceptTypes.any { it.startsWith("image/") }) "image/*" else "*/*"
                return try {
                    startActivityForResult(Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(kind), PICTURE)
                    true
                } catch (e: RuntimeException) {
                    picture = null
                    false
                }
            }
        })
        setContentView(web)
        web.loadUrl("file:///android_asset/index.html")
    }

    override fun onDestroy() {
        worker.shutdown()
        web.destroy()
        super.onDestroy()
    }

    /** Called from host.js. The answer goes back through Host.done(id, ok, value). */
    @JavascriptInterface
    fun call(id: Int, method: String, json: String) = background(id) { handle(id, method, JSONObject(json)) }

    private fun background(id: Int, work: () -> Unit) = worker.execute {
        try {
            work()
        } catch (e: Throwable) {
            fail(id, e)
        }
    }

    private fun handle(id: Int, method: String, q: JSONObject) {
        when (method) {
            "find" -> rememberedDevice()?.let { done(id, it) } ?: askFolder(id)
            "pick" -> askFolder(id)
            "check" -> done(id, Check.run(this, contentResolver, chosen ?: savedFolder()))
            "themes" -> themes(q).let { done(id, JSONObject().put("all", JSONArray(it.all())).put("ours", JSONArray(it.ours())).put("used", it.used() ?: JSONObject.NULL)) }
            "read" -> {
                val answer = JSONObject()
                for ((name, data) in themes(q).read(q.getString("theme"))) answer.put(name, Base64.encodeToString(data, Base64.NO_WRAP))
                done(id, answer)
            }
            "save" -> {
                save(q)
                done(id, true)
            }
            "copy-theme" -> {
                themes(q).copy(q.getString("theme"), q.getString("name"))
                done(id, true)
            }
            "rename-theme" -> {
                themes(q).rename(q.getString("theme"), q.getString("name"))
                done(id, true)
            }
            "drop-theme" -> {
                val themes = themes(q)
                keepBackup(themes, q.getString("theme"), "The theme couldn't be backed up, so it wasn't deleted.")
                themes.delete(q.getString("theme"))
                done(id, true)
            }
            "file" -> {
                zipData = Base64.decode(q.getString("data"), Base64.DEFAULT)
                zipCall = id
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(if (q.getString("name").endsWith(".zip")) "application/zip" else "application/octet-stream").putExtra(Intent.EXTRA_TITLE, q.getString("name"))
                start(id, intent, ZIP)
            }
            "builds" -> {
                val asset = { name: String -> Base64.encodeToString(assets.open("startup/$name").use { it.readBytes() }, Base64.NO_WRAP) }
                done(id, JSONObject().put("ip6g", asset("ip6g.ipod")).put("ipvd", asset("ipvd.ipod")).put("license", asset("COPYING")))
            }
            "startup" -> {
                val startup = startup(q)
                val now = startup.now()
                val text = { data: ByteArray -> Base64.encodeToString(data, Base64.NO_WRAP) }
                done(id, JSONObject().put("now", text(now)).put("kept", startup.kept()?.let(text) ?: JSONObject.NULL).put("full", text(startup.full(now))))
            }
            "keep-startup" -> {
                startup(q).write(Base64.decode(q.getString("data"), Base64.DEFAULT))
                done(id, true)
            }
            "open-link" -> {
                val url = Check.LINKS[q.getString("name")] ?: throw IOException("Unknown page")
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                done(id, true)
            }
            "open-releases" -> {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(RELEASES)))
                done(id, true)
            }
            "fetch" -> done(id, Base64.encodeToString(Link.fetch(q.getString("url")), Base64.NO_WRAP))
            "presets" -> done(id, presets(q).list())
            "preset" -> done(id, presets(q).read(q.getString("name")))
            "keep-preset" -> {
                presets(q).keep(q.getString("name"), q.getJSONObject("preset"))
                done(id, true)
            }
            "drop-preset" -> {
                presets(q).delete(q.getString("name"))
                done(id, true)
            }
            else -> throw IOException("Unknown request")
        }
    }

    private fun save(q: JSONObject) {
        val theme = q.getString("theme")
        val encoded = q.getJSONObject("files")
        val files = encoded.keys().asSequence().associateWith { Base64.decode(encoded.getString(it), Base64.DEFAULT) }
        Themes.check(theme, files.keys)
        val themes = themes(q)
        if (q.getBoolean("over")) {
            keepBackup(themes, theme, "The old theme couldn't be backed up, so nothing was changed.")
        } else if (themes.exists(theme)) {
            throw IOException("There is already a theme with that name on this iPod.")
        }
        themes.save(theme, files)
    }

    private fun keepBackup(themes: Themes, theme: String, otherwise: String) {
        val old = themes.backup(theme)
        val stamp = SimpleDateFormat("yyyy-MM-dd HHmmss", Locale.US).format(Date())
        try {
            saveBackup("$theme $stamp.zip", old)
        } catch (e: Exception) {
            throw IOException("$otherwise (${e.message})")
        }
    }

    private fun store(q: JSONObject) = SafStore(contentResolver, Uri.parse(q.getString("dev")))

    private fun startup(q: JSONObject) = Startup(store(q)) { model -> assets.open("startup/$model.ipod").use { it.readBytes() } }

    private fun themes(q: JSONObject) = Themes(store(q))

    private fun device(tree: Uri) =
        JSONArray().put(JSONObject().put("id", tree.toString()).put("label", SafStore(contentResolver, tree).label))

    private fun savedFolder(): Uri? = getPreferences(MODE_PRIVATE).getString("tree", null)?.let(Uri::parse)

    /** The iPod chosen last time, or null if it isn't plugged in now. */
    private fun rememberedDevice(): JSONArray? {
        val saved = savedFolder() ?: return null
        return try {
            device(saved).also { chosen = saved }
        } catch (e: IOException) {
            null
        } catch (e: RuntimeException) {
            null
        }
    }

    private fun askFolder(id: Int) {
        folderCall = id
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
            .addFlags(READ_WRITE or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
            .putExtra("android.content.extra.SHOW_ADVANCED", true)
        start(id, intent, FOLDER)
    }

    private fun start(id: Int, intent: Intent, code: Int) = runOnUiThread {
        try {
            startActivityForResult(intent, code)
        } catch (e: RuntimeException) {
            fail(id, IOException("This phone has no file picker the app can open."))
        }
    }

    override fun onActivityResult(code: Int, result: Int, data: Intent?) {
        val uri = if (result == RESULT_OK) data?.data else null
        when (code) {
            PICTURE -> {
                picture?.onReceiveValue(uri?.let { arrayOf(it) })
                picture = null
            }
            FOLDER -> folderCall.let { id -> background(id) { folderChosen(id, uri) } }
            ZIP -> {
                val id = zipCall
                val bytes = zipData
                zipData = null
                background(id) { zipPlaceChosen(id, uri, bytes) }
            }
        }
    }

    private fun folderChosen(id: Int, uri: Uri?) {
        if (uri == null) return done(id, null)
        chosen = uri
        // The setup check then says what is missing.
        if (uri.authority == STORAGE && !SafStore(contentResolver, uri, anyFolder = true).hasRockbox) return done(id, JSONArray())
        val found = device(uri)
        contentResolver.takePersistableUriPermission(uri, READ_WRITE)
        getPreferences(MODE_PRIVATE).edit().putString("tree", uri.toString()).apply()
        done(id, found)
    }

    private fun zipPlaceChosen(id: Int, uri: Uri?, bytes: ByteArray?) {
        if (uri == null) return done(id, null)
        if (bytes == null) throw IOException("Android closed the app meanwhile. Save the file again.")
        val out = contentResolver.openOutputStream(uri, "wt") ?: throw IOException("That place can't be written to.")
        out.use { it.write(bytes) }
        done(id, "the place you chose")
    }

    private fun saveBackup(name: String, data: ByteArray) {
        if (Build.VERSION.SDK_INT < 29) { // older phones: the app's own folder needs no permission
            val folder = getExternalFilesDir("Backups") ?: throw IOException("no storage")
            File(folder, name).writeBytes(data)
            return
        }
        val row = ContentValues().apply {
            put("_display_name", name)
            put("mime_type", "application/zip")
            put("relative_path", "Download/Desktop95")
        }
        val uri = contentResolver.insert(Uri.parse("content://media/external/downloads"), row) ?: throw IOException("Downloads isn't available")
        val out = contentResolver.openOutputStream(uri) ?: throw IOException("Downloads can't be written to")
        out.use { it.write(data) }
    }

    private fun done(id: Int, value: Any?) = answer(id, true, if (value is String) JSONObject.quote(value) else value.toString())

    private fun fail(id: Int, e: Throwable) {
        val message = if (e is SecurityException) "Android no longer allows access to that folder. Tap Choose folder and pick the iPod again."
        else e.message ?: e.toString()
        answer(id, false, JSONObject.quote(message))
    }

    private fun answer(id: Int, ok: Boolean, json: String) {
        val script = "Host.done($id,$ok,${json.replace('\u2028', ' ').replace('\u2029', ' ')})"
        runOnUiThread { if (!isDestroyed) web.evaluateJavascript(script, null) }
    }

    private companion object {
        const val PICTURE = 1
        const val FOLDER = 2
        const val ZIP = 3

        const val STORAGE = "com.android.externalstorage.documents"

        /** Where new versions come out. */
        const val RELEASES = "https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic/releases/latest"
        const val LIGHT_NAVIGATION_BAR = 0x10 // View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR, newer than the SDK used here
        const val READ_WRITE = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
    }
}
