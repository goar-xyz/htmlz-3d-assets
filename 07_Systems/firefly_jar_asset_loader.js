import { Script, Asset } from 'playcanvas';

/**
 * Standalone PlayCanvas v2+ asset loader for GLB containers and PNG textures.
 */
export class FireflyJarAssetLoader extends Script {
  static scriptName = 'fireflyJarAssetLoader';

  baseUrl = './assets/';
  loaded = new Map();

  async loadContainer(name, url) {
    if (this.loaded.has(name)) return this.loaded.get(name);
    const asset = new Asset(name, 'container', { url: this.baseUrl + url });
    this.app.assets.add(asset);
    await new Promise((resolve, reject) => {
      asset.once('load', resolve);
      asset.once('error', (err) => reject(new Error(err)));
      this.app.assets.load(asset);
    });
    this.loaded.set(name, asset);
    return asset;
  }

  async loadTexture(name, url) {
    if (this.loaded.has(name)) return this.loaded.get(name);
    const asset = new Asset(name, 'texture', { url: this.baseUrl + url });
    this.app.assets.add(asset);
    await new Promise((resolve, reject) => {
      asset.once('load', resolve);
      asset.once('error', (err) => reject(new Error(err)));
      this.app.assets.load(asset);
    });
    this.loaded.set(name, asset);
    return asset;
  }

  async loadAll(manifest, onProgress = () => {}) {
    const entries = Object.entries(manifest || {});
    let done = 0;
    const total = Math.max(1, entries.length);
    const results = {};
    for (const [key, item] of entries) {
      if (item.format === 'glb') {
        results[key] = await this.loadContainer(key, item.file);
      } else if (item.format === 'png') {
        results[key] = await this.loadTexture(key, item.file);
      }
      onProgress(++done / total);
    }
    return results;
  }
}
