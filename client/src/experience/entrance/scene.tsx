import { useLayoutEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector2, Vector3, Color, WebGLRenderTarget } from "three";
import type { SceneModule } from "../scenes/contracts";
import type { LoadedImage, LoadedTexture } from "../assets/values";
import { assetRegistry } from "../assets/assetRuntime";
import { motionScheduler } from "../motion/gsapRuntime";
import { QUALITY_TIERS } from "../quality/profiles";
import { qualityController } from "../quality/qualityRuntime";
import { createJourney } from "../journey/journey";
import { createWorld } from "./world";
import { channel, newTake } from "./channel";
import { catalog } from "./catalog";
import { skipsIntro } from "./intro";
import { end } from "./timing";

// The opening of the site is one scene in the shared renderer: the entrance
// film, then the hero, book, street and worlds of the journey. The settled hero
// is already standing beyond the entrance's last sheet, so the film ends on the
// picture the journey continues from.
export const prepare: SceneModule["prepare"] = async ({
  assets,
  resources,
  signal,
}) => {
  if (!assets) throw Error("Origin requires scene assets");
  assetRegistry.ensure(...catalog);
  const direct = skipsIntro();
  const journey = createJourney({
    scope: resources,
    signal,
    eager: direct,
    tier: () => QUALITY_TIERS.indexOf(qualityController.getSnapshot().effectiveTier),
    redraw: () => motionScheduler.requestRender(),
    onProgress: (share: number) => {
      take.hero = share;
    },
  });
  const take = newTake(journey, direct);
  channel.set(take);
  resources.onDispose(() => {
    if (channel.get() === take) channel.set(null);
  });
  resources.onDispose(motionScheduler.subscribeFrame(journey.tick));

  const font = document.fonts.load("360px Anton").then((faces) => {
    if (!faces.length) throw Error("Missing Anton");
    take.font = true;
  });
  async function loadEntrance() {
    const prints = ["proof", "estate", "aghnam", "monstel", "efreshha"].map(
      (id) => assets!.acquire<LoadedImage>("origin/" + id),
    );
    const sky = assets!.acquire<LoadedTexture>("origin/dusk");
    take.transfer = () => {
      const { stage, transfer } = sky.progress();
      if (stage === "ready") return 29;
      return transfer.total
        ? 26 * Math.min(1, transfer.loaded / transfer.total)
        : 0;
    };
    take.releasePictures = () => {
      take.pictures = null;
      for (const print of prints) print.release();
    };
    const [texture] = await Promise.all([
      sky.ready,
      Promise.all(prints.map((p) => p.ready)).then((values) => {
        take.pictures = values.map((v) => v.bitmap);
      }),
      font,
    ]);
    signal.throwIfAborted();
    const world = resources.own(await createWorld(texture.texture));
    signal.throwIfAborted();
    take.assembled = true;
    return { world, sky };
  }
  const [entrance] = await Promise.all([
    direct ? null : loadEntrance(),
    journey.start(),
    font,
  ]);
  signal.throwIfAborted();

  const picture = entrance
    ? resources.own(new WebGLRenderTarget(1, 1, { samples: 4 }))
    : null;
  let film = entrance;
  const warm = entrance ? [0.65, 3.18, 4.4] : [];
  const point = new Vector3();
  let fence: WebGLSync | null = null;
  let submitted = false;
  let pictured = false;
  resources.onDispose(() => {
    fence = null;
  });

  // The entrance never plays twice in one load: free its geometry, targets and sky.
  function retire() {
    if (!film) return;
    film.world.dispose();
    film.sky.release();
    picture?.dispose();
    film = null;
  }

  function View() {
    const renderer = useThree((state) => state.gl);
    useLayoutEffect(() => {
      const clear = renderer.getClearColor(new Color());
      const alpha = renderer.getClearAlpha();
      const previous = renderer.debug.onShaderError;
      renderer.setClearColor("#08090d", 1);
      renderer.debug.onShaderError = () => {
        take.failed = true;
      };
      return () => {
        renderer.setRenderTarget(null);
        renderer.setClearColor(clear, alpha);
        renderer.debug.onShaderError = previous;
      };
    }, [renderer]);
    // Priority 1: this scene submits its own passes with the shared renderer.
    useFrame(({ gl, scene, camera, size, invalidate }) => {
      const context = gl.getContext() as WebGL2RenderingContext;
      if (context.isContextLost() || take.failed || signal.aborted) return;
      try {
        if (take.ready && (take.film === end || !film)) {
          retire();
          journey.draw(gl);
          return;
        }
        if (film && picture) {
          if (!pictured) {
            // First to the canvas, so the live hero's programs exist before it is shown.
            journey.backdrop(gl, null);
            const { x, y } = gl.getDrawingBufferSize(new Vector2());
            picture.setSize(x, y);
            journey.backdrop(gl, picture);
            gl.setRenderTarget(null);
            film.world.beyond.show(picture.texture);
            pictured = true;
          }
          const warming = warm.shift();
          film.world.update(
            warming ?? take.film,
            camera,
            size.width / size.height,
            gl,
            scene,
            warming === undefined ? take.visual : 1,
          );
          gl.render(scene, camera);
          if (warming !== undefined) {
            invalidate();
            return;
          }
          if (take.film === 2) {
            const view = camera.clone();
            take.project = (x, y, z) => {
              point
                .set((x - 427.42) * 0.006, (559.88 - y) * 0.006, z)
                .project(view);
              return [(1 + point.x) / 2, (1 - point.y) / 2];
            };
          } else take.project = undefined;
        } else journey.backdrop(gl, null);
        if (take.ready) return;
        if (!submitted) {
          fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
          context.flush();
          submitted = true;
          invalidate();
          return;
        }
        if (fence) {
          const result = context.clientWaitSync(fence, 0, 0);
          if (result === context.TIMEOUT_EXPIRED) {
            invalidate();
            return;
          }
          context.deleteSync(fence);
          fence = null;
          if (result === context.WAIT_FAILED)
            throw Error("GPU preparation failed");
        }
        take.ready = true;
      } catch (error) {
        take.failed = true;
        console.error("Origin render failed", error);
      }
    }, 1);
    return film ? <primitive object={film.world.group} dispose={null} /> : null;
  }

  return { View, frameMode: "demand" };
};
