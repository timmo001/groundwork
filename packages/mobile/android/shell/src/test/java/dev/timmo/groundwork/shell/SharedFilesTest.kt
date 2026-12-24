/**
 * The rules that guard a shared file: which addresses are taken from another
 * app, who may read one back, and for how long.
 */
package dev.timmo.groundwork.shell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SharedFilesTest {
  private val app = "dev.example.app"
  private val allowed = setOf("https://appassets.androidplatform.net", "https://app.example")
  private var time = 0L
  private val store = SharedStore { time }

  private fun entry(open: () -> java.io.InputStream? = { "abc".byteInputStream() }) = SharedEntry("text/plain", open)

  private fun ask(
    id: String = store.add(entry()),
    method: String = "GET",
    vararg headers: Pair<String, String> = arrayOf("Origin" to "https://app.example"),
  ) = SharedRules.answer(method, id, headers.toMap(), allowed, store)

  private fun status(vararg headers: Pair<String, String>) = ask(headers = headers).status

  private fun accepts(scheme: String?, authority: String?, provider: (String) -> String? = { "other.app" }) =
    SharedRules.accepts(scheme, authority, app, provider)

  @Test
  fun takesOnlyAnotherAppsContent() {
    assertTrue(accepts("content", "media"))
    assertTrue(accepts("content", "0@media"))
    assertFalse(accepts("file", null))
    assertFalse(accepts("file", ""))
    assertFalse(accepts("android.resource", app))
    assertFalse(accepts("https", "app.example"))
    assertFalse(accepts("content", null))
  }

  @Test
  fun refusesTheAppsOwnProviders() {
    for (authority in listOf(app, "$app.groundwork.capture", "0@$app.groundwork.capture", "0@1@$app")) {
      assertFalse(authority, accepts("content", authority))
    }

    // Whatever its name says
    val ours = { name: String -> if (name == "files.elsewhere") app else null }

    assertFalse(accepts("content", "files.elsewhere", ours))
    assertFalse(accepts("content", "10@files.elsewhere", ours))
  }

  @Test
  fun answersAnAllowedOriginWithTheFile() {
    val reply = ask()

    assertEquals(200, reply.status)
    assertEquals("text/plain", reply.type)
    assertEquals("abc", reply.body.reader().readText())
    assertEquals("https://app.example", reply.headers["Access-Control-Allow-Origin"])
    assertGuarded(reply)
  }

  @Test
  fun checksTheOrigin() {
    assertEquals(200, status("origin" to "https://app.example"))
    assertEquals(403, status("Origin" to "https://app.example.evil.test"))
    assertEquals(403, status("Origin" to "https://app.example:8443"))
    assertEquals(403, status("Origin" to "null"))
    assertEquals(403, status("Origin" to "https://evil.test", "Referer" to "https://app.example/"))
    assertNull(ask(headers = arrayOf("Origin" to "https://evil.test")).headers["Access-Control-Allow-Origin"])
  }

  @Test
  fun readsTheRefererOnlyWithoutAnOrigin() {
    val same = ask(headers = arrayOf("Referer" to "https://appassets.androidplatform.net/index.html"))

    assertEquals(200, same.status)
    assertNull(same.headers["Access-Control-Allow-Origin"])
    assertEquals(200, status("referer" to "https://app.example/page?q=1"))
    assertEquals(403, status("Referer" to "https://app.example.evil.test/"))
    assertEquals(403, status("Referer" to "https://app.example@evil.test/"))
    assertEquals(403, status("Referer" to "https://evil.test/https://app.example"))
    assertEquals(403, status("Referer" to "https://app.example:8443/"))
    assertEquals(403, status("Referer" to "http://app.example/"))
    assertEquals(403, status("Referer" to "not a url"))
    assertEquals(403, status())
    assertEquals(403, status("Sec-Fetch-Site" to "same-origin"))
  }

  @Test
  fun refusesAnythingButGet() {
    for (method in listOf("POST", "HEAD", "OPTIONS")) {
      val reply = ask(method = method)

      assertEquals(405, reply.status)
      assertNull(reply.headers["Access-Control-Allow-Origin"])
      assertGuarded(reply)
    }
  }

  @Test
  fun answersAnAllowedOriginWithAStatusWhenTheFileCannotBeRead() {
    val missing = ask("0".repeat(32))
    val malformed = ask("../shared_prefs")
    val gone = ask(store.add(entry { throw SecurityException("no grant") }))
    val empty = ask(store.add(entry { null }))

    assertEquals(listOf(404, 404, 410, 410), listOf(missing, malformed, gone, empty).map { it.status })

    for (reply in listOf(missing, gone, ask(headers = arrayOf()))) assertGuarded(reply)

    assertEquals("https://app.example", gone.headers["Access-Control-Allow-Origin"])
  }

  @Test
  fun forgetsAfterHalfAnHour() {
    val id = store.add(entry())

    time = SharedStore.TTL_MS - 1
    assertEquals(200, ask(id).status)
    time = SharedStore.TTL_MS
    assertEquals(404, ask(id).status)
  }

  @Test
  fun keepsTheNewest128() {
    val ids = (0..SharedStore.CAPACITY).map { store.add(entry()) }

    assertEquals(ids.size, ids.toSet().size)
    assertTrue(ids.all { Regex("[0-9a-f]{32}").matches(it) })
    assertNull(store.get(ids.first()))
    assertTrue(ids.drop(1).all { store.get(it) != null })
  }

  @Test
  fun releasesAndClears() {
    val (first, second) = listOf(store.add(entry()), store.add(entry()))

    store.release(listOf(first, "unknown"))
    assertNull(store.get(first))
    assertNotNull(store.get(second))
    store.clear()
    assertNull(store.get(second))
  }

  @Test
  fun givesABareMimeType() {
    assertEquals("image/png", SharedRules.typeOf("image/png", "text/plain"))
    assertEquals("text/plain", SharedRules.typeOf(null, "text/plain; charset=utf-8"))
    assertEquals("image/jpeg", SharedRules.typeOf("", "image/*", "image/jpeg"))
    assertEquals("application/octet-stream", SharedRules.typeOf("a/b\r\nX: y", "*/*", null))
  }

  private fun assertGuarded(reply: SharedReply) {
    assertEquals("sandbox; default-src 'none'", reply.headers["Content-Security-Policy"])
    assertEquals("nosniff", reply.headers["X-Content-Type-Options"])
    assertEquals("no-store", reply.headers["Cache-Control"])
  }
}
