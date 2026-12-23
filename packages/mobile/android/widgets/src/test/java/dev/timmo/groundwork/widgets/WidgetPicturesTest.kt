package dev.timmo.groundwork.widgets

import android.graphics.Bitmap
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class WidgetPicturesTest {
  // A quarter of a phone's size each way, to keep the test's bitmaps small
  private val width = 270
  private val height = 600

  /** Android's limit, which refuses the whole update when passed. */
  private val limit = 6L * width * height

  @Test
  fun aPageOfOversizedPicturesStaysUnderAndroidsLimit() {
    for (count in listOf(1, 7, 8, 16)) {
      val pictures = WidgetPictures(WidgetPictures.budget(width, height))
      val made = (0 until count).map { index ->
        // A maker that ignores the size it's asked for
        pictures.get("$index", count, 750, 750) { _, _ -> Bitmap.createBitmap(750, 750, Bitmap.Config.ARGB_8888) }!!
      }

      assertTrue("$count pictures", made.sumOf { it.allocationByteCount.toLong() } <= limit)
    }
  }

  @Test
  fun everySizeSharesOneBitmap() {
    val pictures = WidgetPictures(WidgetPictures.budget(width, height))
    val portrait = pictures.get("a", 2, 400, 200) { w, h -> Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888) }
    val landscape = pictures.get("a", 2, 700, 100) { w, h -> Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888) }

    assertSame(portrait, landscape)
  }

  @Test
  fun aSmallPictureIsAskedForAsItIs() {
    assertEquals(400 to 200, WidgetPictures.fit(400, 200, WidgetPictures.budget(width, height)))
  }
}
