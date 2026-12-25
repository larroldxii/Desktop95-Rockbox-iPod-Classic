package desktop95.customizer

import android.content.ContentResolver
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.DocumentsContract.Document
import java.io.FileNotFoundException
import java.io.IOException

/**
 * The .rockbox folder inside a folder the user picked with Android's own picker.
 * Android's storage provider names documents "VOLUME:path", so files are reached by path. That also
 * works for .rockbox itself, which pickers hide because its name starts with a dot.
 */
class SafStore(private val resolver: ContentResolver, private val tree: Uri, anyFolder: Boolean = false) : Store {
    private val rockbox: String
    val hasRockbox: Boolean
    private val foldersMade = HashSet<String>()

    init {
        if (tree.authority != "com.android.externalstorage.documents")
            throw IOException("Choose the iPod itself in the list of storage devices, not a cloud folder.")
        val id = DocumentsContract.getTreeDocumentId(tree)
        rockbox = when {
            id.endsWith("/.rockbox") || id.endsWith(":.rockbox") -> id
            id.endsWith(":") -> "$id.rockbox"
            else -> "$id/.rockbox"
        }
        hasRockbox = type(rockbox) == Document.MIME_TYPE_DIR
        if (!hasRockbox && !anyFolder)
            throw IOException("There is no Rockbox in the folder you chose. Choose the iPod's top folder, and check that Rockbox is installed on it.")
    }

    val label: String
        get() = rockbox.substringBefore(':').let { if (it == "primary") "This phone (test folder)" else "iPod ($it)" }

    /** Whether the chosen folder can be reached now. */
    val isThere: Boolean
        get() = type(DocumentsContract.getTreeDocumentId(tree)) != null

    private fun uri(id: String): Uri = DocumentsContract.buildDocumentUriUsingTree(tree, id)

    private fun type(id: String): String? =
        try {
            resolver.query(uri(id), arrayOf(Document.COLUMN_MIME_TYPE), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null }
        } catch (e: SecurityException) {
            throw e
        } catch (e: RuntimeException) { // how the provider reports a missing file
            null
        }

    override fun has(path: String) = type("$rockbox/$path") != null

    override fun list(dir: String): List<String> {
        if (!has(dir)) return emptyList()
        val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, "$rockbox/$dir")
        val rows = resolver.query(children, arrayOf(Document.COLUMN_DISPLAY_NAME), null, null, null)
            ?: throw IOException("The iPod can't be read. Reconnect it and try again.")
        return rows.use { generateSequence { if (it.moveToNext()) it.getString(0) else null }.toList() }
    }

    override fun read(path: String): ByteArray =
        (resolver.openInputStream(uri("$rockbox/$path")) ?: throw FileNotFoundException(path)).use { it.readBytes() }

    override fun write(path: String, data: ByteArray) {
        if (!has(path)) create(path, "application/octet-stream") else if (read(path).contentEquals(data)) return
        val out = resolver.openOutputStream(uri("$rockbox/$path"), "wt") ?: throw IOException("Couldn't write $path")
        out.use { it.write(data) }
    }

    override fun delete(path: String) {
        if (!DocumentsContract.deleteDocument(resolver, uri("$rockbox/$path"))) throw IOException("Couldn't delete $path")
    }

    // Android can't rename over a file, so the old one goes just before. The new one is complete by then.
    override fun replace(old: String, fresh: String) {
        if (has(old)) DocumentsContract.deleteDocument(resolver, uri("$rockbox/$old"))
        DocumentsContract.renameDocument(resolver, uri("$rockbox/$fresh"), old.substringAfterLast('/'))
        if (!has(old)) throw IOException("The new program file is on the iPod as $fresh. Rename it to $old in a file manager.")
    }

    private fun create(path: String, mime: String) {
        val dir = path.substringBeforeLast('/', "")
        val name = path.substringAfterLast('/')
        if (dir.isNotEmpty() && foldersMade.add(dir) && !has(dir)) create(dir, Document.MIME_TYPE_DIR)
        val parent = if (dir.isEmpty()) rockbox else "$rockbox/$dir"
        val made = DocumentsContract.createDocument(resolver, uri(parent), mime, name)
            ?: throw IOException("Couldn't create $path. Is the iPod full or write-protected?")
        // Some Android versions add an ending of their own to the name.
        if (!DocumentsContract.getDocumentId(made).endsWith("/$name")) DocumentsContract.renameDocument(resolver, made, name)
        if (!has(path)) throw IOException("Couldn't create $path")
    }
}
