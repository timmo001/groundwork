/**
 * The rules that guard a sign-in: which origin gets it, which headers it is,
 * and that a redirect is never followed with it, whoever sends.
 */
package dev.timmo.groundwork.shell

import com.sun.net.httpserver.HttpServer
import java.net.InetSocketAddress
import java.net.URL
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

class ShellHttpTest {
  private val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
  private val seen = mutableListOf<String>()

  @Before
  fun start() {
    server.createContext("/") { exchange ->
      val path = exchange.requestURI.path
      seen += "${exchange.requestMethod} $path ${exchange.requestHeaders.getFirst("Authorization")}"

      val status = path.removePrefix("/").toIntOrNull() ?: 200

      if (status in 300..399) exchange.responseHeaders.add("Location", "/200")
      exchange.sendResponseHeaders(status, 2)
      exchange.responseBody.use { it.write("ok".toByteArray()) }
    }
    server.start()
  }

  @After fun stop() = server.stop(0)

  private fun send(path: String, method: String = "GET") =
    ShellHttp.send(
      method,
      URL("http://127.0.0.1:${server.address.port}/$path"),
      mapOf("Authorization" to "Bearer key"),
      "{}".takeIf { method != "GET" },
      "application/json",
      2_000,
      2_000,
    )

  @Test
  fun onlyTheServicesOwnOriginMatches() {
    fun same(service: String, path: String) = ShellHttp.resolve(service, path).let { ShellHttp.sameOrigin(it.first, it.second) }

    assertTrue(same("https://app.example/base/", "api/items"))
    assertTrue(same("https://app.example/", "https://APP.example:443/api"))
    assertFalse(same("https://app.example/", "https://other.example/api"))
    assertFalse(same("https://app.example/", "//other.example/api"))
    assertFalse(same("https://app.example/", "http://app.example/api"))
    assertFalse(same("https://app.example/", "https://app.example:8443/api"))
    assertFalse(same("https://app.example/", "https://app.example.other.example/api"))
    assertFalse(same("file:///tmp/", "a"))
    assertFalse(same("https:///base/", "api"))
    assertFalse(same("https://app.example/", "https://user@app.example/api"))
    assertFalse(same("https://app.example/", "https://user:word@app.example/api"))
    assertFalse(same("https://user@app.example/", "api"))
  }

  @Test
  fun cookiesGoOnlyWithoutAnAuthorizationHeader() {
    val jar = { "session=1" }

    assertEquals(mapOf("Cookie" to "session=1"), ShellHttp.signedHeaders(emptyMap(), cookie = jar))
    assertEquals(mapOf("authorization" to "stored"), ShellHttp.signedHeaders(mapOf("authorization" to "stored"), cookie = jar))
    assertEquals(mapOf("Authorization" to "own"), ShellHttp.signedHeaders(emptyMap(), mapOf("Authorization" to "own"), jar))
    assertEquals(emptyMap<String, String>(), ShellHttp.signedHeaders(emptyMap()) { "" })
    assertEquals(mapOf("cookie" to "own"), ShellHttp.signedHeaders(emptyMap(), mapOf("cookie" to "own"), jar))
    assertEquals(mapOf("cookie" to "stored"), ShellHttp.signedHeaders(mapOf("cookie" to "stored"), cookie = jar))
  }

  @Test
  fun theAppsHeadersReplaceStoredOnes() {
    assertEquals(
      mapOf("x-kept" to "1", "Authorization" to "own"),
      ShellHttp.signedHeaders(mapOf("authorization" to "stored", "x-kept" to "1"), mapOf("Authorization" to "own")) { null },
    )
  }

  @Test
  fun aRedirectIsSignedOutAndNotFollowed() {
    for (status in listOf(301, 302, 303, 307, 308)) {
      assertEquals(ShellHttpResult.SignedOut, send("$status"))
    }
    assertEquals(ShellHttpResult.SignedOut, send("302", "POST"))
    assertTrue(seen.none { it.contains("/200") })
  }

  /** Push reads the status of this, so it must be the redirect's own. */
  @Test
  fun anExchangeKeepsOtherSignInHeadersFromARedirect() {
    val url = URL("http://127.0.0.1:${server.address.port}/302")
    val status =
      ShellHttp.exchange("GET", url, mapOf("X-API-Key" to "key", "Cookie" to "session=1"), null, null, 2_000, 2_000) { _, status ->
        status
      }

    assertEquals(302, status)
    assertEquals(listOf("GET /302 null"), seen)
  }

  @Test
  fun statusesBecomeResults() {
    assertEquals(ShellHttpResult.SignedOut, send("401"))
    assertEquals(ShellHttpResult.SignedOut, send("403"))
    assertEquals("ok", (send("500") as ShellHttpResult.HttpError).body)
    assertEquals("ok", (send("200", "POST") as ShellHttpResult.Ok).bytes.decodeToString())
    assertEquals("POST /200 Bearer key", seen.last())
  }
}
