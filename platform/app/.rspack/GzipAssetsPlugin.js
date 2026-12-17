const zlib = require('zlib');

/**
 * Emit a pre-compressed `<asset>.gz` alongside every text-based build output
 * (e.g. app.bundle.<chunkhash>.js -> app.bundle.<chunkhash>.js.gz) so a static
 * host can serve them on Accept-Encoding: gzip without compressing on the fly.
 * Binaries (images, fonts, wasm, onnx models) are skipped: gzip barely shrinks
 * them and the originals stay untouched next to their .gz siblings.
 *
 * Registered by the app build (rsbuild.config.ts) via tools.rspack.plugins.
 * All bundler APIs are taken from `compiler.rspack` inside `apply()` rather
 * than imported from @rspack/core at module scope, so the plugin works against
 * whichever rspack version the running pipeline bundles.
 */
class GzipAssetsPlugin {
  constructor({ test = /\.(?:js|mjs|css|html|svg|json|map|txt|xml)$/i, minSize = 1024 } = {}) {
    this.test = test;
    this.minSize = minSize;
  }

  apply(compiler) {
    const pluginName = 'GzipAssetsPlugin';
    const { sources, Compilation } = compiler.rspack;

    compiler.hooks.thisCompilation.tap(pluginName, compilation => {
      compilation.hooks.processAssets.tap(
        {
          name: pluginName,
          stage: Compilation.PROCESS_ASSETS_STAGE_REPORT,
          additionalAssets: true,
        },
        () => {
          for (const asset of compilation.getAssets()) {
            const { name, source } = asset;

            if (name.endsWith('.gz') || !this.test.test(name)) {
              continue;
            }

            const contents = source.buffer();
            if (contents.length < this.minSize) {
              continue;
            }

            const gzipped = zlib.gzipSync(contents, { level: 9 });
            if (gzipped.length >= contents.length) {
              continue;
            }

            compilation.emitAsset(`${name}.gz`, new sources.RawSource(gzipped));
          }
        }
      );
    });
  }
}

module.exports = GzipAssetsPlugin;
