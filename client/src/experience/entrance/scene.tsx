import { useLayoutEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3, Color } from "three";
import type { SceneModule } from "../scenes/contracts";
import type { LoadedImage, LoadedTexture } from "../assets/values";
import { assetRegistry } from "../assets/assetRuntime";
import { createWorld } from "./world";
import { channel, newTake } from "./channel";
import { catalog } from "./catalog";
import { end } from "./timing";

export const prepare: SceneModule["prepare"] = async ({
  assets,
  resources,
  signal,
}) => {
  if (!assets) throw Error("Origin requires scene assets");
  assetRegistry.ensure(...catalog);
  const take = newTake();
  channel.set(take);
  resources.onDispose(() => {
    if (channel.get() === take) channel.set(null);
  });
  const prints = ["proof", "estate", "aghnam", "monstel", "efreshha"].map(
    (id) => assets.acquire<LoadedImage>("origin/" + id),
  );
  const sky = assets.acquire<LoadedTexture>("origin/dusk");
  take.transfer = () => {
    const { stage, transfer } = sky.progress();
    if (stage === "ready") return 43;
    return transfer.total
      ? 39 * Math.min(1, transfer.loaded / transfer.total)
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
    document.fonts.load("360px Anton").then((faces) => {
      if (!faces.length) throw Error("Missing Anton");
      take.font = true;
    }),
  ]);
  signal.throwIfAborted();
  const world = resources.own(await createWorld(texture.texture));
  signal.throwIfAborted();
  take.assembled = true;
  const warm = [0.65, 3.18, end];
  const point = new Vector3();
  let fence: WebGLSync | null = null;
  let submitted = false;
  let retired = false;
  function View({ reducedMotion }: { reducedMotion: boolean }) {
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
        renderer.setClearColor(clear, alpha);
        renderer.debug.onShaderError = previous;
      };
    }, [renderer]);
    useFrame(({ gl, scene, camera, size, invalidate }, dt) => {
      const context = gl.getContext() as WebGL2RenderingContext;
      if (context.isContextLost() || take.failed || signal.aborted) return;
      const { film, live } = take;
      const warming = warm.shift();
      if (
        film === end &&
        !reducedMotion &&
        take.visible &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        const k = 1 - Math.exp(-Math.min(dt, 0.06) * 4.1);
        live.px += (live.x - live.px) * k;
        live.py += (live.y - live.py) * k;
        live.age += Math.min(dt, 0.06);
        invalidate();
      }
      try {
        world.update(
          warming ?? film,
          camera,
          size.width / size.height,
          gl,
          scene,
          live,
          warming === undefined ? take.visual : 1,
        );
        if (warming !== undefined) {
          invalidate();
          return;
        }
        if (film === 2) {
          const view = camera.clone();
          take.project = (x, y, z) => {
            point
              .set((x - 427.42) * 0.006, (559.88 - y) * 0.006, z)
              .project(view);
            return [(1 + point.x) / 2, (1 - point.y) / 2];
          };
        } else take.project = undefined;
        if (!take.ready) {
          if (!submitted) {
            gl.render(scene, camera);
            fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
            resources.onDispose(() => {
              if (fence) context.deleteSync(fence);
            });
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
        }
        if (film === end && !retired) {
          world.retireEntrance();
          retired = true;
        }
      } catch (error) {
        take.failed = true;
        console.error("Origin render failed", error);
      }
    });
    return <primitive object={world.group} dispose={null} />;
  }

  return { View, frameMode: "demand" };
};
