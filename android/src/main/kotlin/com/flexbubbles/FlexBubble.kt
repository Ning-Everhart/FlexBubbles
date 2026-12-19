package com.flexbubbles

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import org.json.JSONArray
import org.json.JSONObject

/**
 * FlexBubbles — Cross-Platform Parametric Vector Chat Bubble for Android Jetpack Compose.
 * Shares the exact same offline SVG renderer (`assets/FlexSkin/`) as Web, PWA, SillyTavern, and iOS SwiftUI,
 * guaranteeing pixel-identical rendering of all 20 frames, 107 charms, 6 wink modes, and CN/EN label glyphs!
 */
data class FlexBubbleRecipe(
    val id: String = "pink-brown-star-cat",
    val name: String = "粉棕星星猫",
    val rawJson: String? = null,
    val shape: String = "cat",
    val cornerRadius: Float = 16f,
    val curvature: Float = 0.08f,
    val earSize: Float = 15f,
    val innerEar: Boolean = true,
    val innerEarColor: String = "#FADCE4",
    val whiskers: Boolean = true,
    val tail: String = "none",
    val fillEnabled: Boolean = true,
    val fillStyle: String = "blush",
    val fillColor: String = "#FFF3F6",
    val fillSecondaryColor: String = "#FFE3EC",
    val fillOpacity: Float = 0.94f,
    val fillSoftShadow: Boolean = false,
    val borderEnabled: Boolean = true,
    val borderColor: String = "#A89B9E",
    val borderSecondaryColor: String = "#DFB8C4",
    val metallicSilver: Boolean = false,
    val borderOpacity: Float = 0.95f,
    val borderWidth: Float = 2.3f,
    val continuity: String = "breathing",
    val doubleLine: Boolean = false,
    val wobble: Float = 0.12f,
    val textColor: String = "#6E5D63",
    val padTop: Float = 13f,
    val padBottom: Float = 13f,
    val padLeading: Float = 18f,
    val padTrailing: Float = 18f,
    val charmTL: String = "none",
    val charmTR: String = "none",
    val charmBL: String = "twin-stars",
    val charmBR: String = "mochi-wink-cat",
    val eyeStyle: String = "auto",
    val slotEyes: Map<String, String> = emptyMap(),
    val customText: String = "乖~",
    val customTextColor: String = "#9E6448",
    val customTextBgColor: String = "#FFFDF9",
    val accentScatter: String = "sparkles",
    val offsets: Map<String, Pair<Float, Float>> = emptyMap()
) {
    /**
     * Merges all current recipe fields onto any preserved `rawJson` base so `recipe.copy(...)`
     * edits (colors, text, offsets, eyes, border, shape) ALWAYS take effect while keeping unknown fields!
     */
    fun toJsonString(): String {
        val root = if (!rawJson.isNullOrBlank()) JSONObject(rawJson) else JSONObject()
        root.put("version", 1).put("id", id).put("name", name)

        val sil = root.optJSONObject("silhouette") ?: JSONObject()
        sil.put("shape", shape)
            .put("cornerRadius", cornerRadius)
            .put("curvature", curvature)
            .put("earSize", earSize)
            .put("innerEar", innerEar)
            .put("innerEarColor", innerEarColor)
            .put("whiskers", whiskers)
            .put("tail", tail)
        root.put("silhouette", sil)

        val fill = root.optJSONObject("fill") ?: JSONObject()
        fill.put("enabled", fillEnabled)
            .put("style", fillStyle)
            .put("color", fillColor)
            .put("secondaryColor", fillSecondaryColor)
            .put("opacity", fillOpacity)
            .put("softShadow", fillSoftShadow)
        root.put("fill", fill)

        val brd = root.optJSONObject("border") ?: JSONObject()
        brd.put("enabled", borderEnabled)
            .put("color", borderColor)
            .put("secondaryColor", borderSecondaryColor)
            .put("metallicSilver", metallicSilver)
            .put("opacity", borderOpacity)
            .put("width", borderWidth)
            .put("continuity", continuity)
            .put("doubleLine", doubleLine)
            .put("wobble", wobble)
        root.put("border", brd)

        val txt = root.optJSONObject("text") ?: JSONObject()
        val pad = txt.optJSONObject("padding") ?: JSONObject()
        pad.put("top", padTop)
            .put("bottom", padBottom)
            .put("leading", padLeading)
            .put("trailing", padTrailing)
        txt.put("color", textColor).put("padding", pad)
        root.put("text", txt)

        val ch = root.optJSONObject("charms") ?: JSONObject()
        ch.put("topLeft", charmTL)
            .put("topRight", charmTR)
            .put("bottomLeft", charmBL)
            .put("bottomRight", charmBR)
            .put("eyeStyle", eyeStyle)
            .put("customText", customText)
            .put("customTextColor", customTextColor)
            .put("customTextBgColor", customTextBgColor)
            .put("accentScatter", accentScatter)
        for (ek in listOf("topLeftEye", "topRightEye", "bottomLeftEye", "bottomRightEye")) {
            ch.remove(ek)
        }
        for ((eyeKey, eyeVal) in slotEyes) {
            ch.put(eyeKey, eyeVal)
        }
        val offObj = ch.optJSONObject("offsets") ?: JSONObject()
        for (slot in listOf("topLeft", "topRight", "bottomLeft", "bottomRight")) {
            offObj.remove(slot)
        }
        for ((k, v) in offsets) {
            offObj.put(k, JSONObject().put("x", v.first).put("y", v.second))
        }
        ch.put("offsets", offObj)
        root.put("charms", ch)

        return root.toString()
    }

    companion object {
        private val earOccludingIds = setOf(
            "sleeping-kitty", "rainy-cloud", "sleepy-astronaut", "clown-bear-balloon",
            "mochi-fox", "mochi-lion", "mochi-koala", "mochi-piggy", "mochi-bear",
            "mochi-bunny", "mochi-snowman", "mochi-chick", "mochi-frog",
            "mochi-hedgehog", "mochi-ghost"
        )

        fun occludesTopCorner(charmId: String): Boolean = earOccludingIds.contains(charmId)

        fun fromJson(json: String): FlexBubbleRecipe {
            val root = JSONObject(json)
            val sil = root.optJSONObject("silhouette") ?: JSONObject()
            val fill = root.optJSONObject("fill") ?: JSONObject()
            val brd = root.optJSONObject("border") ?: JSONObject()
            val txt = root.optJSONObject("text") ?: JSONObject()
            val pad = txt.optJSONObject("padding") ?: JSONObject()
            val ch = root.optJSONObject("charms") ?: JSONObject()
            val offJson = ch.optJSONObject("offsets")
            val offMap = mutableMapOf<String, Pair<Float, Float>>()
            if (offJson != null) {
                for (slot in listOf("topLeft", "topRight", "bottomLeft", "bottomRight")) {
                    val o = offJson.optJSONObject(slot)
                    if (o != null) {
                        offMap[slot] = Pair(
                            o.optDouble("x", 0.0).toFloat(),
                            o.optDouble("y", 0.0).toFloat()
                        )
                    }
                }
            }
            val eyeMap = mutableMapOf<String, String>()
            for (ek in listOf("topLeftEye", "topRightEye", "bottomLeftEye", "bottomRightEye")) {
                if (ch.has(ek)) eyeMap[ek] = ch.optString(ek, "inherit")
            }
            val fc = fill.optString("color", "#FFF3F6")
            val bc = brd.optString("color", "#A89B9E")
            return FlexBubbleRecipe(
                id = root.optString("id", "custom"),
                name = root.optString("name", "自定义气泡"),
                rawJson = json,
                shape = sil.optString("shape", "cat"),
                cornerRadius = sil.optDouble("cornerRadius", 16.0).toFloat(),
                curvature = sil.optDouble("curvature", 0.08).toFloat(),
                earSize = sil.optDouble("earSize", 15.0).toFloat(),
                innerEar = sil.optBoolean("innerEar", true),
                innerEarColor = sil.optString("innerEarColor", "#FADCE4"),
                whiskers = sil.optBoolean("whiskers", false),
                tail = sil.optString("tail", "none"),
                fillEnabled = fill.optBoolean("enabled", true),
                fillStyle = fill.optString("style", "blush"),
                fillColor = fc,
                fillSecondaryColor = fill.optString("secondaryColor", fc),
                fillOpacity = fill.optDouble("opacity", 0.94).toFloat(),
                fillSoftShadow = fill.optBoolean("softShadow", false),
                borderEnabled = brd.optBoolean("enabled", true),
                borderColor = bc,
                borderSecondaryColor = brd.optString("secondaryColor", bc),
                metallicSilver = brd.optBoolean("metallicSilver", false),
                borderOpacity = brd.optDouble("opacity", 0.95).toFloat(),
                borderWidth = brd.optDouble("width", 2.3).toFloat(),
                continuity = brd.optString("continuity", "breathing"),
                doubleLine = brd.optBoolean("doubleLine", false),
                wobble = brd.optDouble("wobble", 0.12).toFloat(),
                textColor = txt.optString("color", "#6E5D63"),
                padTop = pad.optDouble("top", 13.0).toFloat(),
                padBottom = pad.optDouble("bottom", 13.0).toFloat(),
                padLeading = pad.optDouble("leading", 18.0).toFloat(),
                padTrailing = pad.optDouble("trailing", 18.0).toFloat(),
                charmTL = ch.optString("topLeft", "none"),
                charmTR = ch.optString("topRight", "none"),
                charmBL = ch.optString("bottomLeft", "none"),
                charmBR = ch.optString("bottomRight", "none"),
                eyeStyle = ch.optString("eyeStyle", "auto"),
                slotEyes = eyeMap,
                customText = ch.optString("customText", "乖~"),
                customTextColor = ch.optString("customTextColor", "#9E6448"),
                customTextBgColor = ch.optString("customTextBgColor", "#FFFDF9"),
                accentScatter = ch.optString("accentScatter", "none"),
                offsets = offMap
            )
        }
    }
}

@Composable
fun FlexBubble(
    recipe: FlexBubbleRecipe,
    modifier: Modifier = Modifier,
    isSender: Boolean = false,
    mirrorForSender: Boolean = true,
    content: @Composable () -> Unit
) {
    val isLoaf = recipe.shape.startsWith("loaf-")
    val hasLeft = recipe.charmTL != "none" || recipe.charmBL != "none"
    val hasRight = recipe.charmTR != "none" || recipe.charmBR != "none"
    val hasTopBig = FlexBubbleRecipe.occludesTopCorner(recipe.charmTL) || FlexBubbleRecipe.occludesTopCorner(recipe.charmTR)
    val baseL = (if (isLoaf) maxOf(recipe.padLeading, 24f) else recipe.padLeading) + if (hasLeft) 3f else 0f
    val baseR = recipe.padTrailing + if (hasRight) 3f else 0f
    val baseT = if (isLoaf) minOf(recipe.padTop, 8f) else (recipe.padTop + if (hasTopBig) 3f else 0f)
    val baseB = if (isLoaf) minOf(recipe.padBottom, 8f) else recipe.padBottom
    val pStart = if (isSender && mirrorForSender) baseR else baseL
    val pEnd = if (isSender && mirrorForSender) baseL else baseR
    val pad = PaddingValues(start = pStart.dp, top = baseT.dp, end = pEnd.dp, bottom = baseB.dp)

    val payload = remember(recipe, isSender, mirrorForSender) {
        JSONArray()
            .put(JSONObject(recipe.toJsonString()))
            .put(isSender)
            .put(mirrorForSender)
            .toString()
    }

    Box(modifier.defaultMinSize(minWidth = 44.dp, minHeight = if (isLoaf) 30.dp else 36.dp)) {
        BoxWithConstraints(Modifier.matchParentSize(), contentAlignment = Alignment.Center) {
            AndroidView(
                factory = { context -> FlexSkinView(context) },
                modifier = Modifier.requiredSize(maxWidth + 168.dp, maxHeight + 168.dp),
                update = { view -> view.updateScene(payload) }
            )
        }
        Box(Modifier.padding(pad)) { content() }
    }
}

private class FlexSkinView(context: android.content.Context) : android.webkit.WebView(context) {
    private var pending = ""
    private var ready = false

    init {
        setBackgroundColor(android.graphics.Color.TRANSPARENT)
        isClickable = false
        isFocusable = false
        importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        settings.javaScriptEnabled = true
        settings.textZoom = 100
        settings.allowFileAccess = true
        settings.blockNetworkLoads = true
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = false
        isHorizontalScrollBarEnabled = false
        isVerticalScrollBarEnabled = false
        webViewClient = object : android.webkit.WebViewClient() {
            override fun onPageFinished(view: android.webkit.WebView, url: String) {
                ready = true
                paint()
            }
        }
        loadUrl("file:///android_asset/FlexSkin/page.html")
    }

    override fun onTouchEvent(event: android.view.MotionEvent): Boolean = false

    fun updateScene(value: String) {
        if (pending == value) return
        pending = value
        paint()
    }

    private fun paint() {
        if (ready && pending.isNotEmpty()) {
            evaluateJavascript("setScene(...JSON.parse(" + JSONObject.quote(pending) + "))", null)
        }
    }
}
