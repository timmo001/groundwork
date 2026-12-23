package dev.timmo.groundwork.shell

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PushTest {
  private val endpoint = "https://push.example/abc"

  @Test
  fun `a registration made with another key or an unknown one is replaced`() {
    assertTrue(otherKey(endpoint, "old", "new"))
    assertTrue(otherKey(endpoint, null, "new"))
    assertTrue(otherKey(null, "old", "new"))
  }

  @Test
  fun `a registration with the same key, or none at all, is kept`() {
    assertFalse(otherKey(endpoint, "new", "new"))
    assertFalse(otherKey(null, "new", "new"))
    assertFalse(otherKey(null, null, "new"))
  }
}
