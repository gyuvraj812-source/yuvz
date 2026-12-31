package com.example

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import android.view.View
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color as ComposeColor
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.example.ui.theme.MyApplicationTheme
import java.io.IOException

private const val LOCAL_ASSET_HOST = "appassets.androidplatform.net"
private const val START_URL = "https://$LOCAL_ASSET_HOST/assets/game/index.html"

class AndroidGameBridge(private val context: Context) {
  @JavascriptInterface
  fun vibrate(durationMs: Long) {
    val safeMs = durationMs.coerceIn(5L, 250L)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val manager = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
        manager?.defaultVibrator?.vibrate(
          VibrationEffect.createOneShot(safeMs, VibrationEffect.DEFAULT_AMPLITUDE)
        )
      } else {
        @Suppress("DEPRECATION")
        val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          vibrator?.vibrate(
            VibrationEffect.createOneShot(safeMs, VibrationEffect.DEFAULT_AMPLITUDE)
          )
        } else {
          @Suppress("DEPRECATION")
          vibrator?.vibrate(safeMs)
        }
      }
    } catch (_: Exception) {
      // Gracefully ignore when device has no vibrator motor
    }
  }
}

private fun mimeTypeForPath(path: String): String {
  return when {
    path.endsWith(".html", ignoreCase = true) -> "text/html"
    path.endsWith(".css", ignoreCase = true) -> "text/css"
    path.endsWith(".js", ignoreCase = true) -> "application/javascript"
    path.endsWith(".json", ignoreCase = true) -> "application/json"
    path.endsWith(".png", ignoreCase = true) -> "image/png"
    path.endsWith(".jpg", ignoreCase = true) || path.endsWith(".jpeg", ignoreCase = true) -> "image/jpeg"
    path.endsWith(".svg", ignoreCase = true) -> "image/svg+xml"
    path.endsWith(".webp", ignoreCase = true) -> "image/webp"
    path.endsWith(".mp3", ignoreCase = true) -> "audio/mpeg"
    path.endsWith(".ogg", ignoreCase = true) -> "audio/ogg"
    path.endsWith(".wav", ignoreCase = true) -> "audio/wav"
    else -> "application/octet-stream"
  }
}

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    hideSystemBars()

    setContent {
      MyApplicationTheme {
        StickmanGameScreen(onExitApp = { finish() })
      }
    }
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) hideSystemBars()
  }

  private fun hideSystemBars() {
    try {
      val controller = WindowInsetsControllerCompat(window, window.decorView)
      controller.systemBarsBehavior =
        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
      controller.hide(WindowInsetsCompat.Type.systemBars())
    } catch (_: Exception) {
      // Safe fallback on devices that restrict immersive mode
    }
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun StickmanGameScreen(onExitApp: () -> Unit) {
  val context = LocalContext.current
  val lifecycleOwner = LocalLifecycleOwner.current
  var webViewRef by remember { mutableStateOf<WebView?>(null) }
  var webViewInstanceKey by remember { mutableStateOf(0) }

  BackHandler {
    val wv = webViewRef
    if (wv != null && wv.isAttachedToWindow) {
      wv.evaluateJavascript("(window.SVZApp && window.SVZApp.handleBack()) ? '1' : '0'") { res ->
        if (res == "\"0\"" || res == "null") {
          onExitApp()
        }
      }
    } else {
      onExitApp()
    }
  }

  DisposableEffect(lifecycleOwner, webViewRef) {
    val observer = LifecycleEventObserver { _, event ->
      val wv = webViewRef ?: return@LifecycleEventObserver
      when (event) {
        Lifecycle.Event.ON_PAUSE -> wv.onPause()
        Lifecycle.Event.ON_RESUME -> wv.onResume()
        Lifecycle.Event.ON_DESTROY -> {
          try {
            wv.destroy()
          } catch (_: Exception) {}
        }
        else -> Unit
      }
    }
    lifecycleOwner.lifecycle.addObserver(observer)
    onDispose {
      lifecycleOwner.lifecycle.removeObserver(observer)
    }
  }

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(ComposeColor(0xFF0E1A2B))
      .testTag("game_container")
  ) {
    androidx.compose.runtime.key(webViewInstanceKey) {
      AndroidView(
        modifier = Modifier
          .fillMaxSize()
          .testTag("game_webview"),
        factory = { ctx ->
          WebView(ctx).apply {
            setBackgroundColor(Color.parseColor("#0E1A2B"))
            isHorizontalScrollBarEnabled = false
            isVerticalScrollBarEnabled = false
            overScrollMode = View.OVER_SCROLL_NEVER
            isFocusable = true
            isFocusableInTouchMode = true

            settings.apply {
              javaScriptEnabled = true
              domStorageEnabled = true
              allowFileAccess = true
              allowContentAccess = true
              mediaPlaybackRequiresUserGesture = false
              useWideViewPort = true
              loadWithOverviewMode = true
              setSupportZoom(false)
              builtInZoomControls = false
              displayZoomControls = false
              cacheMode = WebSettings.LOAD_DEFAULT
            }

            addJavascriptInterface(AndroidGameBridge(context.applicationContext), "AndroidBridge")

            webChromeClient = object : WebChromeClient() {
              override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                if (consoleMessage != null) {
                  Log.d(
                    "SVZWeb",
                    "${consoleMessage.messageLevel()}: ${consoleMessage.message()} (${consoleMessage.sourceId()}:${consoleMessage.lineNumber()})"
                  )
                }
                return true
              }
            }

            webViewClient = object : WebViewClient() {
              override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
              ): WebResourceResponse? {
                val uri = request?.url ?: return null
                if (uri.host != LOCAL_ASSET_HOST) return null
                val path = uri.path ?: return null
                if (!path.startsWith("/assets/")) return null
                val assetPath = path.removePrefix("/assets/")
                return try {
                  val stream = ctx.assets.open(assetPath)
                  val headers = mapOf("Access-Control-Allow-Origin" to "*")
                  WebResourceResponse(mimeTypeForPath(assetPath), "UTF-8", 200, "OK", headers, stream)
                } catch (_: IOException) {
                  null
                }
              }

              override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
              ): Boolean {
                val host = request?.url?.host
                return host != LOCAL_ASSET_HOST
              }

              override fun onRenderProcessGone(
                view: WebView?,
                detail: RenderProcessGoneDetail?
              ): Boolean {
                try {
                  view?.destroy()
                } catch (_: Exception) {}
                webViewRef = null
                webViewInstanceKey++
                return true
              }
            }

            loadUrl(START_URL)
            requestFocus()
            webViewRef = this
          }
        }
      )
    }
  }
}
