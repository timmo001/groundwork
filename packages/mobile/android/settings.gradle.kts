/**
 * Builds the Android shell and widget modules on their own, to check them
 * here. Apps take `shell/`, and `widgets/` when they have widgets, through
 * the sync and include them from their own settings.
 */
pluginManagement {
  repositories {
    google()
    mavenCentral()
    gradlePluginPortal()
  }
}

dependencyResolutionManagement {
  repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
  repositories {
    google()
    mavenCentral()
  }
}

rootProject.name = "groundwork-mobile"

include(":shell", ":widgets")
