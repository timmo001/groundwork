package dev.timmo.groundwork.shell

import org.junit.Assert.assertEquals
import org.junit.Test

class ShareQueueTest {
  private var now = 0L
  private val timers = mutableListOf<Pair<Long, () -> Unit>>()
  private val asking = mutableListOf<() -> Unit>()
  private val sent = mutableListOf<String>()
  private val queue = ShareQueue({ delay, run -> timers.add(now + delay to run) }, { asking.add(it) })

  private fun add(name: String, files: Boolean) = queue.add(if (files) ({}) else null) { sent.add(name) }

  private fun answer(index: Int) {
    asking[index]()
    pass(0)
  }

  private fun pass(ms: Long) {
    now += ms
    while (true) {
      val due = timers.filter { it.first <= now }.minByOrNull { it.first } ?: return
      timers.remove(due)
      due.second()
    }
  }

  @Test
  fun sendsInTheOrderTheyCame() {
    add("text", files = false)
    assertEquals(listOf("text"), sent)

    add("slow", files = true)
    add("after", files = false)
    add("quick", files = true)
    answer(1)
    assertEquals(listOf("text"), sent)

    answer(0)
    assertEquals(listOf("text", "slow", "after", "quick"), sent)
  }

  @Test
  fun aShareThatIsNeverAnsweredGoesAfterTheLimit() {
    add("stuck", files = true)
    add("text", files = false)
    pass(1_000)
    add("picture", files = true)
    answer(1)
    pass(ShareQueue.LIMIT_MS - 1_001)
    assertEquals(emptyList<String>(), sent)

    pass(1)
    assertEquals(listOf("stuck", "text", "picture"), sent)

    answer(0)
    assertEquals(listOf("stuck", "text", "picture"), sent)
  }

  @Test
  fun nothingIsSentOnceClosed() {
    add("slow", files = true)
    add("text", files = false)
    queue.close()
    answer(0)
    pass(ShareQueue.LIMIT_MS)

    assertEquals(emptyList<String>(), sent)
  }
}
