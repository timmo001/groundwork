/**
 * The Android demo's Camera, voice and files page. Only the download needs a
 * server.
 *
 * @module
 */
import { h } from "@timmo001/groundwork-ui";

import {
  askPermission,
  demoCard,
  reachable,
  serverCard,
  type DemoCard,
  type DemoContext,
} from "./android-card.ts";

/** A size as a person reads it. */
const size = (bytes: number) => {
  if (bytes < 1_000) return `${bytes} B`;

  if (bytes < 1_000_000) return `${Math.round(bytes / 1_000)} kB`;

  return `${(bytes / 1_000_000).toFixed(1)} MB`;
};

/**
 * Asks from the press in the app, and says so when the answer is no. A
 * browser asks for itself as the camera or microphone opens.
 */
const allowed = async (
  context: DemoContext,
  card: DemoCard,
  id: "camera" | "microphone",
) => {
  if (!context.mobile.shell) return true;

  if ((await askPermission(context, id)) === "granted") return true;

  card.show("refused", `The ${id} is off for this app.`, { settings: "app" });

  return false;
};

const fileInput = (attributes: Record<string, string>) =>
  h("input", { type: "file", hidden: true, ...attributes });

const photoCard = (context: DemoContext) => {
  const photo = fileInput({ accept: "image/*", capture: "environment" });
  const video = fileInput({ accept: "video/*", capture: "environment" });
  const preview = h("div", { class: "demo-preview" });
  let address: string | undefined;

  const open = async (input: HTMLInputElement, again: string) => {
    // A desktop browser ignores `capture` and offers files instead
    if (!(await context.mobile.cameraAvailable())) {
      card.show("unavailable", "There's no camera to open from here.");

      return;
    }

    if (!(await allowed(context, card, "camera"))) return;

    // A slow answer to the prompt outlives the press that may open the camera
    if (!navigator.userActivation.isActive) {
      card.show("done", again, { badge: "Allowed" });

      return;
    }

    input.click();
  };

  const card = demoCard(context, {
    heading: "Take a photo or a video",
    text: "Opens the phone's camera and hands the result to the page.",
    uses: ['<input type="file" capture>', "mobile.cameraAvailable"],
    preview: [preview, photo, video],
    actions: [
      {
        label: "Take photo",
        primary: true,
        press: () => open(photo, "Press Take photo again."),
      },
      {
        label: "Record video",
        press: () => open(video, "Press Record video again."),
      },
    ],
  });

  for (const input of [photo, video]) {
    const taken = input === photo;

    input.addEventListener("change", () => {
      const file = input.files?.[0];

      if (file === undefined) return;

      if (address !== undefined) URL.revokeObjectURL(address);

      address = URL.createObjectURL(file);
      preview.replaceChildren(
        taken
          ? h("img", { src: address, alt: "The photo you took" })
          : h("video", { src: address, controls: true, playsinline: true }),
      );
      card.show("done", `${file.name}, ${size(file.size)}`);
      input.value = "";
    });
    input.addEventListener("cancel", () => {
      card.show("canceled", taken ? "No photo taken." : "No video recorded.");
    });
  }

  return card.element;
};

const liveCard = (context: DemoContext) => {
  const video = h("video", { autoplay: true, playsinline: true, hidden: true });
  const meter = h("gw-meter", { label: "Microphone level", hidden: true });
  const preview = h("div", { class: "demo-preview" }, video, meter);
  let streams: MediaStream[] = [];
  let audio: AudioContext | undefined;
  let level: ReturnType<typeof setInterval> | undefined;
  // Stopping drops whatever is still opening
  let stops = 0;

  const stop = () => {
    const running = streams.length > 0;

    stops += 1;

    for (const stream of streams)
      for (const track of stream.getTracks()) track.stop();

    streams = [];
    clearInterval(level);
    void audio?.close();
    audio = undefined;
    video.srcObject = null;
    video.hidden = true;
    meter.hidden = true;

    return running;
  };

  const open = async (
    id: "camera" | "microphone",
    constraints: MediaStreamConstraints,
  ) => {
    const stopsBefore = stops;

    if (!(await allowed(context, card, id))) return undefined;

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      if (stopsBefore !== stops) {
        for (const track of stream.getTracks()) track.stop();

        return undefined;
      }

      streams.push(stream);

      return stream;
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;

      if (error.name === "NotAllowedError")
        card.show("refused", `The ${id} is off for this app.`, {
          settings: "app",
        });
      else if (error.name === "NotFoundError")
        card.show("unavailable", `There's no ${id} here.`);
      else throw error;

      return undefined;
    }
  };

  const card = demoCard(context, {
    heading: "See and hear live",
    text: "The camera and microphone in the page, stopped when you leave it.",
    uses: ["navigator.mediaDevices.getUserMedia", "media"],
    preview: [preview],
    actions: [
      {
        label: "Start camera",
        primary: true,
        press: async () => {
          stop();

          const stream = await open("camera", {
            video: { facingMode: "environment" },
          });

          if (stream === undefined) return;

          video.muted = true;
          video.srcObject = stream;
          video.hidden = false;
          card.show("running", "The camera is live.");
        },
      },
      {
        label: "Listen to microphone",
        press: async () => {
          stop();

          // Made in the press, or it starts suspended
          const listening = new AudioContext();

          audio = listening;

          const stream = await open("microphone", { audio: true });

          if (stream === undefined) return;

          const analyser = listening.createAnalyser();
          const samples = new Uint8Array(analyser.fftSize);

          listening.createMediaStreamSource(stream).connect(analyser);
          await listening.resume();
          meter.hidden = false;
          level = setInterval(() => {
            analyser.getByteTimeDomainData(samples);

            const peak = samples.reduce(
              (most, sample) => Math.max(most, Math.abs(sample - 128)),
              0,
            );

            meter.value = Math.round((peak / 128) * 100);
          }, 100);
          card.show("running", "Listening. Say something.");
        },
      },
      {
        label: "Stop",
        press: () => {
          if (stop()) card.show("done", "Stopped.");
          else card.show("done", "Nothing was running.");
        },
      },
    ],
  });

  context.onLeave(() => {
    if (stop())
      card.show("canceled", "Stopped when you left.", { badge: "Stopped" });
  });

  return card.element;
};

const scanCard = (context: DemoContext) => {
  const code = h("gw-qr", {
    value: "groundwork-demo://camera",
    label: "A link to this page",
    hidden: true,
  });

  const card = demoCard(context, {
    heading: "Scan a QR code",
    text: "A full-screen scanner that needs no Google Play services.",
    uses: ["mobile.scanQr", "<gw-qr>"],
    preview: [h("div", { class: "demo-preview" }, code)],
    actions: [
      {
        label: "Scan",
        primary: true,
        shell: true,
        press: async () => {
          if (!(await allowed(context, card, "camera"))) return;

          const text = await context.mobile.scanQr({
            hint: "Point at a QR code",
          });

          if (text === undefined) card.show("canceled", "Nothing scanned.");
          else card.show("done", `It reads ${text}`);
        },
      },
      {
        label: "Show one to scan",
        press: () => {
          code.hidden = !code.hidden;
          card.show(
            "done",
            code.hidden ? "Hidden." : "Scan it with another phone.",
          );
        },
      },
    ],
  });

  return card.element;
};

const speechCard = (context: DemoContext) => {
  const card = demoCard(context, {
    heading: "Speak to type",
    text: "Opens the phone's own speech prompt, with no microphone permission.",
    uses: ["mobile.speechAvailable", "mobile.recognizeSpeech"],
    actions: [
      {
        label: "Speak",
        primary: true,
        shell: true,
        press: async () => {
          if (!(await context.mobile.speechAvailable())) {
            card.show("unavailable", "This phone has no speech app.");

            return;
          }

          const heard = await context.mobile.recognizeSpeech({
            prompt: "Say something",
          });

          if (heard === undefined)
            card.show("canceled", "Canceled, or nothing was heard.");
          else card.show("done", `Heard "${heard}"`);
        },
      },
    ],
  });

  return card.element;
};

const kinds = [
  { label: "One picture", accept: "image/*" },
  { label: "Several", accept: "", multiple: true },
  { label: "A picture or PDF", accept: "image/*,application/pdf" },
  { label: "Markdown or text", accept: ".md,.txt" },
];

const filesCard = (context: DemoContext) => {
  const inputs = kinds.map(({ accept, multiple = false }) =>
    fileInput(multiple ? { accept, multiple: "" } : { accept }),
  );

  const card = demoCard(context, {
    heading: "Pick files",
    text: "Android's own picker, for one file, several or some kinds only.",
    uses: ['<input type="file" accept multiple>'],
    preview: inputs,
    actions: kinds.map(({ label }, index) => ({
      label,
      press: () => inputs[index]?.click(),
    })),
  });

  for (const input of inputs) {
    input.addEventListener("change", () => {
      const names = [...(input.files ?? [])].map(
        (file) => `${file.name} (${size(file.size)})`,
      );

      if (names.length === 0) return;

      card.show("done", names.join(", "));
      input.value = "";
    });
    input.addEventListener("cancel", () =>
      card.show("canceled", "Nothing picked."),
    );
  }

  return card.element;
};

const saveCard = (context: DemoContext) => {
  const save = async (name: string, type: string, contents: string | Blob) => {
    await context.mobile.saveFile({ name, type, contents });
    card.show(
      "done",
      context.mobile.shell
        ? `Saved ${name} to Downloads.`
        : `Your browser downloaded ${name}.`,
    );
  };

  const card = demoCard(context, {
    heading: "Save a file",
    text: "Keeps a file the page made in the phone's Downloads.",
    uses: ["mobile.saveFile"],
    actions: [
      {
        label: "Save text",
        primary: true,
        press: () =>
          save(
            "groundwork-demo.txt",
            "text/plain",
            `Saved from the Groundwork demo at ${new Date().toISOString()}\n`,
          ),
      },
      {
        label: "Save data",
        press: () =>
          save(
            "groundwork-demo.json",
            "application/json",
            new Blob([JSON.stringify({ from: "Groundwork demo" })]),
          ),
      },
    ],
  });

  return card.element;
};

const downloadCard = (context: DemoContext) => {
  const card = demoCard(context, {
    heading: "Download a file",
    text: "A download link goes to Android's download manager.",
    uses: ["downloads"],
    actions: [
      {
        label: "Download from the server",
        primary: true,
        server: true,
        press: async () => {
          const server = context.server() ?? "";

          if (!(await reachable(server))) {
            card.show("failed", "The server didn't answer.");

            return;
          }

          location.assign(new URL("download.txt", server));
          card.show(
            "running",
            context.mobile.shell
              ? "Android is downloading it, and says when it's done."
              : "Your browser is downloading it.",
            { badge: "Downloading" },
          );
        },
      },
    ],
  });

  return card.element;
};

export const cameraCards = (context: DemoContext) => [
  photoCard(context),
  liveCard(context),
  scanCard(context),
  speechCard(context),
  filesCard(context),
  saveCard(context),
  downloadCard(context),
  serverCard(context),
];
