/**
 * The demo's Gradle build: the app module, and the shell and widgets modules
 * from `packages/mobile/android`. An app made from the template takes them
 * through the sync into `shell/` and `widgets/` and points `projectDir` there.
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

rootProject.name = "android-app"

include(":app", ":shell", ":widgets")

project(":shell").projectDir = file("../../../packages/mobile/android/shell")
project(":widgets").projectDir = file("../../../packages/mobile/android/widgets")
