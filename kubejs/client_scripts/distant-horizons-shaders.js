// Christmas Craft 2026 - Distant Horizons with shaders (client).
// With shaders on, the Iris shader pipeline that exists while a world is still opening does not line up with Distant
// Horizons: far terrain is drawn through nearby blocks and water has no surface. Reloading the shader pipeline once
// the loading screen has gone cures it, and so does reloading after the window or the GUI scale changes (seen
// 2026-12-06 with DH 3.4.0, Iris 1.8.14-beta.1 and Complementary Reimagined r5.9.3; a reload made while the loading
// screen was still up did not hold).
// So: once DH has its depth texture and no loading screen is up, reload the shader pipeline three seconds later, and
// again one second after the window size or GUI scale changes. Nothing happens with shaders off.

var dhShaderTex = -1
var dhShaderSize = ''
var dhShaderDueIn = -1
var DH_SHADER_OPEN_TICKS = 60
var DH_SHADER_RESIZE_TICKS = 20

function dhShaderDepthTexture() {
  var proxy = Java.loadClass('com.seibel.distanthorizons.api.DhApi$Delayed').renderProxy
  if (proxy == null) return -1
  var tex = proxy.getDhDepthTextureGlId()
  return tex != null && tex.success ? tex.payload : -1
}

function dhShaderLoadingScreenUp() {
  if (Client.screen == null) return false
  var name = String(Client.screen)
  return name.indexOf('FadeScreen') >= 0 || name.indexOf('LevelScreen') >= 0 || name.indexOf('LoadingScreen') >= 0 ||
    name.indexOf('ProgressScreen') >= 0
}

ClientEvents.tick(event => {
  if (!Platform.isLoaded('distanthorizons') || !Platform.isLoaded('iris')) return
  if (Client.level == null) {   // title screen, or between worlds
    dhShaderTex = -1
    dhShaderSize = ''
    dhShaderDueIn = -1
    return
  }
  try {
    if (dhShaderLoadingScreenUp()) return
    var tex = dhShaderDepthTexture()
    if (tex <= 0) return
    var size = Client.window.width + 'x' + Client.window.height + '@' + Client.window.guiScale
    if (tex != dhShaderTex) {
      dhShaderDueIn = DH_SHADER_OPEN_TICKS
    } else if (size != dhShaderSize && dhShaderDueIn < DH_SHADER_RESIZE_TICKS) {
      dhShaderDueIn = DH_SHADER_RESIZE_TICKS
    }
    dhShaderTex = tex
    dhShaderSize = size
    if (dhShaderDueIn < 0 || --dhShaderDueIn > 0) return
    dhShaderDueIn = -1
    var Iris = Java.loadClass('net.irisshaders.iris.Iris')
    if (!Iris.getIrisConfig().areShadersEnabled()) return
    Iris.reload()
    console.info('Distant Horizons: shader pipeline reloaded (depth texture ' + tex + ', window ' + size + ')')
  } catch (e) {
    dhShaderDueIn = -1
    console.error('Distant Horizons: could not reload the shader pipeline: ' + e)
  }
})
