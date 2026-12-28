package dev.timmo.groundwork.widgets

import android.content.Context
import kotlin.random.Random
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment

@RunWith(RobolectricTestRunner::class)
class WidgetStoreTest {
  private val context: Context = RuntimeEnvironment.getApplication()
  private val store = WidgetStore(context)

  @Test
  fun allTakesInALaterItemAndAPickedListDoesNot() {
    val items = listOf("a", "b", "c")
    val opened = WidgetTicks.of(null, many = true).list(items)
    val all = opened.choice(items, null)!!
    val picked = opened.tick("b", false, items, null).choice(items, null)!!

    assertEquals(WidgetChoice.All(), all)
    assertEquals(WidgetChoice.Picked(listOf("a", "c")), picked)
    assertEquals(listOf("a", "b", "c", "d"), all.from(items + "d") { it })
    assertEquals(listOf("a", "c"), picked.from(items + "d") { it })
    assertNull(opened.toggle(items).choice(items, null))
  }

  @Test
  fun aPickedListOnlyChangesWhenTheUserChangesIt() {
    // "c" is picked or not, but isn't listed
    val listed = listOf("a", "b")

    for (ids in listOf(listOf("a", "b"), listOf("a", "c"))) {
      val before = WidgetChoice.Picked(ids)
      val opened = WidgetTicks.of(before, many = true).list(listed)

      val tickedBack = opened.tick("a", false, listed, before).tick("a", true, listed, before)

      assertEquals(before, opened.choice(listed, before))
      assertEquals(before, tickedBack.choice(listed, before))
    }

    val before = WidgetChoice.Picked(listOf("a", "c"))
    val opened = WidgetTicks.of(before, many = true).list(listed)
    val everything = WidgetTicks.of(WidgetChoice.Picked(listOf("a", "b")), many = true)

    assertEquals(WidgetChoice.All(), everything.toggle(listed).toggle(listed).choice(listed, before))
    assertEquals(WidgetChoice.All(), opened.tick("b", true, listed, before).choice(listed, before))
    assertNull(opened.tick("a", false, listed, before).choice(listed, before))
  }

  @Test
  fun aRemovedWidgetLeavesNothing() {
    store.choose(1, WidgetChoice.All())
    store.ask(1)
    store.finish(1, store.ticket(1)!!, WidgetLoad.Ready("content"), 10)
    store.write(1, "picture", byteArrayOf(1))

    store.remove(intArrayOf(1))

    assertNull(store.choice(1))
    assertNull(store.state(1).content)
    assertFalse(store.directory(1).exists())
  }

  @Test
  fun aRestoreMovesChoicesEvenWhenIdsOverlap() {
    store.choose(1, WidgetChoice.Picked(listOf("a")))
    store.choose(2, WidgetChoice.Picked(listOf("b")))
    store.ask(1)
    store.finish(1, store.ticket(1)!!, WidgetLoad.Ready("a's"), 10)

    store.restore(intArrayOf(1, 2), intArrayOf(2, 3))

    assertNull(store.choice(1))
    assertEquals(WidgetChoice.Picked(listOf("a")), store.choice(2))
    assertEquals(WidgetChoice.Picked(listOf("b")), store.choice(3))
    assertNull(store.state(2).content)
  }

  @Test
  fun aLoadThatFailsKeepsTheLastContent() {
    store.ask(1)
    store.finish(1, store.ticket(1)!!, WidgetLoad.Ready("content"), 10)
    store.ask(1)
    store.finish(1, store.ticket(1)!!, WidgetLoad.Offline, 20)

    assertEquals(WidgetState(null, WidgetStatus.Offline, "content", 10, false), store.state(1))
  }

  @Test
  fun aTimedLoadLeavesATapsWaiting() {
    store.ask(1)
    store.finish(1, store.ticket(1)!!, WidgetLoad.Ready("first"), 10)

    val ticket = store.timedTicket(1)

    store.ask(1)

    assertEquals(WidgetFinish.Done, store.finishTimed(1, ticket, WidgetLoad.Ready("timed"), 20))
    assertEquals(WidgetState(null, WidgetStatus.Ready, "timed", 20, true), store.state(1))
  }

  @Test
  fun aTimedLoadForAnEarlierChoiceIsDropped() {
    store.choose(1, WidgetChoice.All())
    store.ask(1)
    store.stop(1)

    val ticket = store.timedTicket(1)

    store.choose(1, WidgetChoice.Picked(listOf("a")))

    assertEquals(WidgetFinish.Dropped, store.finishTimed(1, ticket, WidgetLoad.Ready("all of them"), 20))
    assertNull(store.state(1).content)
    assertEquals(0, store.state(1).loadedAt)
  }

  @Test
  fun aTimedLoadForARemovedWidgetLeavesNothing() {
    store.ask(1)

    val ticket = store.timedTicket(1)

    store.remove(intArrayOf(1))
    store.write(1, "picture", byteArrayOf(1))

    assertEquals(WidgetFinish.Dropped, store.finishTimed(1, ticket, WidgetLoad.Ready("content"), 20))
    assertNull(store.state(1).content)
    assertFalse(store.directory(1).exists())
  }

  @Test
  fun aTimedLoadThatFailsKeepsTheLastContent() {
    store.ask(1)
    store.finish(1, store.ticket(1)!!, WidgetLoad.Ready("content"), 10)
    store.finishTimed(1, store.timedTicket(1), WidgetLoad.Offline, 20)

    assertEquals(WidgetState(null, WidgetStatus.Offline, "content", 10, false), store.state(1))
  }

  @Test
  fun aStoredChoiceWithNoOrderKeepsTheAppsOrder() {
    // As written before there was an order, its ids in another one
    context.getSharedPreferences("groundwork.widgets", Context.MODE_PRIVATE)
      .edit()
      .putString("1.choice", """["c","a"]""")
      .apply()

    assertEquals(listOf("a", "c"), store.choice(1)!!.from(listOf("a", "b", "c")) { it })
  }

  @Test
  fun aLaterItemJoinsEverythingLastAndNotAPickedList() {
    val later = listOf("a", "b", "c", "d")

    assertEquals(listOf("c", "a", "b", "d"), WidgetChoice.All(listOf("c", "a", "b")).from(later) { it })
    assertEquals(listOf("c", "a"), WidgetChoice.Picked(listOf("a", "c"), listOf("c", "a", "b")).from(later) { it })
  }

  @Test
  fun anAwayItemKeepsItsPlaceThroughAReorderAndASave() {
    val before = WidgetChoice.All(listOf("a", "b", "c", "d"))
    val listed = listOf("a", "c", "d")
    val order = WidgetOrder().move("d", 1, listed, before)
    val ticks = WidgetTicks.of(before, many = true).list(listed)

    store.choose(1, ticks.choice(listed, before, order.stored(listed, before))!!)

    assertEquals(listOf("a", "b", "d", "c"), store.choice(1)!!.from(before.order.sorted()) { it })
  }

  @Test
  fun onlyANewOrderKeepsTheContent() {
    val ids = listOf("a", "b")

    store.choose(1, WidgetChoice.Picked(ids))
    store.ask(1)
    store.finish(1, store.ticket(1)!!, WidgetLoad.Ready("content"), 10)
    store.write(1, "picture", byteArrayOf(1))

    store.choose(1, WidgetChoice.Picked(ids, listOf("b", "a")))

    assertEquals("content", store.state(1).content)
    assertTrue(store.directory(1).resolve("picture").exists())

    store.choose(2, WidgetChoice.All())
    store.restore(intArrayOf(1, 2), intArrayOf(2, 3))

    assertEquals(WidgetChoice.Picked(ids, listOf("b", "a")), store.choice(2))
    assertEquals(WidgetChoice.All(), store.choice(3))

    store.ask(2)
    store.finish(2, store.ticket(2)!!, WidgetLoad.Ready("content"), 20)
    store.choose(2, WidgetChoice.Picked(listOf("a"), listOf("b", "a")))

    assertNull(store.state(2).content)
  }

  /** Asking, choosing, removing and finishing in any order ends on the latest, with no spinner. */
  @Test
  fun crossedLoadsEndOnTheLatestChoice() {
    repeat(500) { seed ->
      val random = Random(seed)
      val id = seed + 100
      var ticket: WidgetTicket? = null
      var loaded: WidgetChoice? = null
      var removed = false

      fun finish() {
        val started = ticket ?: return
        val result = WidgetLoad.Ready(started.choice.toString())

        ticket = if (store.finish(id, started, result, 1) == WidgetFinish.Again) store.ticket(id) else null
      }

      store.choose(id, WidgetChoice.All())

      repeat(12) {
        when (random.nextInt(5)) {
          0 -> if (!removed) store.ask(id)
          1 -> if (!removed) {
            store.choose(id, WidgetChoice.Picked(listOf(random.nextInt(3).toString())))
            store.ask(id)
          }
          2 -> if (ticket == null) ticket = store.ticket(id)
          3 -> finish()
          4 -> if (random.nextInt(4) == 0) {
            store.remove(intArrayOf(id))
            removed = true
          }
        }
      }

      if (ticket == null) ticket = store.ticket(id)
      while (ticket != null) finish()
      loaded = store.choice(id)

      val state = store.state(id)

      assertFalse("seed $seed", state.loading)
      if (removed) {
        assertNull("seed $seed", state.content)
        assertNull("seed $seed", loaded)
      } else if (state.content != null) {
        assertEquals("seed $seed", loaded.toString(), state.content)
      }
    }
  }
}
