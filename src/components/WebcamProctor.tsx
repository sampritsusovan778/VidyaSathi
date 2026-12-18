"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { FaceDetector, FaceDetectorResult } from "@mediapipe/tasks-vision";

export type WebcamStatus =
  | "LOADING"
  | "FACE_VERIFIED"
  | "NO_FACE"
  | "MULTIPLE_FACES"
  | "UNAVAILABLE";

export interface WebcamProctorProps {
  active: boolean;
  locale: "en" | "hi";
  onViolation: (type: "NO_FACE" | "MULTIPLE_FACES", message: string) => void;
  onInfo?: (type: string, message: string) => void;
  onWebcamActiveChange?: (isActive: boolean) => void;
}

const MEDIAPIPE_VERSION = "1.4.0";
const LOCAL_WASM_URL = "/mediapipe/wasm";
const CDN_WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const LOCAL_MODEL_URL = "/mediapipe/models/blaze_face_short_range.tflite";
const FALLBACK_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";

const CAPTURE_WIDTH = 320;
const CAPTURE_HEIGHT = 240;
const DETECT_INTERVAL_MS = 1200;

interface DetectorHolder {
  detector: FaceDetector;
  delegate: "GPU" | "CPU";
}

// Module-level singleton promise so React Strict Mode double-mount never initializes MediaPipe twice
let detectorSingletonPromise: Promise<DetectorHolder> | null = null;

async function createDetectorWithDelegate(
  vision: typeof import("@mediapipe/tasks-vision"),
  filesetResolver: Awaited<
    ReturnType<typeof import("@mediapipe/tasks-vision").FilesetResolver.forVisionTasks>
  >,
  modelPath: string,
  delegate: "GPU" | "CPU"
): Promise<FaceDetector> {
  const detector = await vision.FaceDetector.createFromOptions(
    filesetResolver,
    {
      baseOptions: {
        modelAssetPath: modelPath,
        delegate,
      },
      runningMode: "IMAGE",
      minDetectionConfidence: 0.35,
    }
  );

  // Verify first inference works cleanly on a tiny warm-up canvas before accepting delegate
  const warmup = document.createElement("canvas");
  warmup.width = 16;
  warmup.height = 16;
  try {
    detector.detect(warmup);
  } catch (err) {
    try {
      detector.close();
    } catch {
      // Ignore close cleanup failure
    }
    throw err;
  }

  return detector;
}

async function initSharedFaceDetector(
  forceCpu = false
): Promise<DetectorHolder> {
  const vision = await import("@mediapipe/tasks-vision");
  const wasmCandidates = [LOCAL_WASM_URL, CDN_WASM_URL];
  const modelCandidates = [LOCAL_MODEL_URL, FALLBACK_MODEL_URL];
  let lastError: unknown = null;

  for (const wasmUrl of wasmCandidates) {
    let filesetResolver: Awaited<
      ReturnType<typeof import("@mediapipe/tasks-vision").FilesetResolver.forVisionTasks>
    >;
    try {
      filesetResolver = await vision.FilesetResolver.forVisionTasks(wasmUrl);
    } catch (wasmErr) {
      console.error(
        `[WebcamProctor] WASM fileset failed for ${wasmUrl}, trying fallback:`,
        wasmErr
      );
      lastError = wasmErr;
      continue;
    }

    for (const modelUrl of modelCandidates) {
      if (!forceCpu) {
        try {
          const gpuDetector = await createDetectorWithDelegate(
            vision,
            filesetResolver,
            modelUrl,
            "GPU"
          );
          return { detector: gpuDetector, delegate: "GPU" };
        } catch (gpuErr) {
          console.error(
            "[WebcamProctor] GPU delegate unavailable, falling back to CPU:",
            gpuErr
          );
          lastError = gpuErr;
        }
      }

      try {
        const cpuDetector = await createDetectorWithDelegate(
          vision,
          filesetResolver,
          modelUrl,
          "CPU"
        );
        return { detector: cpuDetector, delegate: "CPU" };
      } catch (cpuErr) {
        console.error(
          `[WebcamProctor] CPU delegate failed for model ${modelUrl} (${wasmUrl}):`,
          cpuErr
        );
        lastError = cpuErr;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Failed to initialize FaceDetector");
}

function getSharedFaceDetector(forceCpu = false): Promise<DetectorHolder> {
  if (!detectorSingletonPromise || forceCpu) {
    detectorSingletonPromise = initSharedFaceDetector(forceCpu).catch((err) => {
      detectorSingletonPromise = null;
      throw err;
    });
  }
  return detectorSingletonPromise;
}

function waitForVideoReady(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve, reject) => {
    if (
      video.readyState >= 2 &&
      video.videoWidth > 0 &&
      video.videoHeight > 0
    ) {
      resolve();
      return;
    }

    let settled = false;
    const timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanupListeners();
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        resolve();
      } else {
        reject(new Error("Webcam stream produced zero-sized video frames."));
      }
    }, 6000);

    const onReady = () => {
      if (settled) return;
      if (
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0
      ) {
        settled = true;
        clearTimeout(timeoutId);
        cleanupListeners();
        resolve();
      }
    };

    const cleanupListeners = () => {
      video.removeEventListener("loadeddata", onReady);
      video.removeEventListener("canplay", onReady);
      video.removeEventListener("resize", onReady);
    };

    video.addEventListener("loadeddata", onReady);
    video.addEventListener("canplay", onReady);
    video.addEventListener("resize", onReady);
  });
}

function drawBoundingBoxes(
  canvas: HTMLCanvasElement | null,
  result: FaceDetectorResult
) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const detections = result.detections ?? [];
  if (detections.length === 0) return;

  const boxColor = detections.length === 1 ? "#22c55e" : "#ef4444";
  ctx.strokeStyle = boxColor;
  ctx.lineWidth = 3;

  for (const det of detections) {
    const box = det.boundingBox;
    if (!box) continue;
    ctx.strokeRect(box.originX, box.originY, box.width, box.height);
  }
}

export function WebcamProctor({
  active,
  locale,
  onViolation,
  onInfo,
  onWebcamActiveChange,
}: WebcamProctorProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const initializedRef = useRef(false);

  const onViolationRef = useRef(onViolation);
  const onInfoRef = useRef(onInfo);
  const onWebcamActiveChangeRef = useRef(onWebcamActiveChange);

  onViolationRef.current = onViolation;
  onInfoRef.current = onInfo;
  onWebcamActiveChangeRef.current = onWebcamActiveChange;

  const [status, setStatus] = useState<WebcamStatus>("LOADING");
  const [noFaceStreak, setNoFaceStreak] = useState(0);
  const [faceCountReadout, setFaceCountReadout] = useState(0);
  const [errorReason, setErrorReason] = useState<string | null>(null);

  useEffect(() => {
    if (!active) {
      initializedRef.current = false;
      onWebcamActiveChangeRef.current?.(false);
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let badStreak = 0;
    let lastStrikeAt = 0;
    let infoLogged = false;
    let currentHolder: DetectorHolder | null = null;

    const captureCanvas = document.createElement("canvas");
    captureCanvas.width = CAPTURE_WIDTH;
    captureCanvas.height = CAPTURE_HEIGHT;
    const captureCtx = captureCanvas.getContext("2d");

    const stopAllStreams = () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      const overlayCtx = overlayCanvasRef.current?.getContext("2d");
      if (overlayCtx && overlayCanvasRef.current) {
        overlayCtx.clearRect(
          0,
          0,
          overlayCanvasRef.current.width,
          overlayCanvasRef.current.height
        );
      }
    };

    const cleanup = () => {
      cancelled = true;
      initializedRef.current = false;
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      stopAllStreams();
      onWebcamActiveChangeRef.current?.(false);
    };

    const handleUnavailable = (reason: string) => {
      if (cancelled) return;
      stopAllStreams();
      setStatus("UNAVAILABLE");
      setErrorReason(reason);
      onWebcamActiveChangeRef.current?.(false);
      if (!infoLogged) {
        infoLogged = true;
        onInfoRef.current?.("CAMERA_UNAVAILABLE", reason);
      }
    };

    const init = async () => {
      setStatus("LOADING");
      setNoFaceStreak(0);
      setFaceCountReadout(0);
      setErrorReason(null);

      if (
        typeof window === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        handleUnavailable("Webcam API unavailable in this browser.");
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: CAPTURE_WIDTH },
            height: { ideal: CAPTURE_HEIGHT },
            facingMode: "user",
          },
          audio: false,
        });
      } catch (err) {
        console.error("[WebcamProctor] getUserMedia error:", err);
        handleUnavailable("Camera permission denied or no webcam detected.");
        return;
      }

      if (cancelled) {
        stopAllStreams();
        return;
      }

      const video = videoRef.current;
      if (!video) {
        stopAllStreams();
        return;
      }

      video.srcObject = stream;
      try {
        await video.play();
        await waitForVideoReady(video);
      } catch (err) {
        console.error("[WebcamProctor] Video play/readiness error:", err);
        handleUnavailable("Unable to start camera video stream.");
        return;
      }

      if (cancelled) {
        stopAllStreams();
        return;
      }

      try {
        initializedRef.current = true;
        currentHolder = await getSharedFaceDetector(false);
      } catch (err) {
        console.error("[WebcamProctor] MediaPipe init failed:", err);
        const msg =
          err instanceof Error ? err.message : "Face model failed to load.";
        handleUnavailable(`Model error: ${msg}`);
        return;
      }

      if (cancelled) {
        stopAllStreams();
        return;
      }

      onWebcamActiveChangeRef.current?.(true);

      const runDetectionTick = async () => {
        if (cancelled || !currentHolder || !videoRef.current || !captureCtx) {
          return;
        }
        const v = videoRef.current;
        if (v.readyState < 2 || v.videoWidth === 0 || v.videoHeight === 0) {
          return;
        }

        captureCtx.drawImage(v, 0, 0, CAPTURE_WIDTH, CAPTURE_HEIGHT);

        let result: FaceDetectorResult;
        try {
          result = currentHolder.detector.detect(captureCanvas);
        } catch (err) {
          console.error("[WebcamProctor] Inference error:", err);
          if (currentHolder.delegate === "GPU") {
            try {
              currentHolder = await getSharedFaceDetector(true);
              result = currentHolder.detector.detect(captureCanvas);
            } catch (cpuErr) {
              console.error(
                "[WebcamProctor] CPU fallback inference failed:",
                cpuErr
              );
              const msg =
                cpuErr instanceof Error
                  ? cpuErr.message
                  : "Inference error occurred.";
              handleUnavailable(`Detection error: ${msg}`);
              return;
            }
          } else {
            return;
          }
        }

        if (cancelled) return;

        drawBoundingBoxes(overlayCanvasRef.current, result);
        const faceCount = result.detections?.length ?? 0;
        setFaceCountReadout(faceCount);

        if (faceCount === 1) {
          badStreak = 0;
          setNoFaceStreak(0);
          setStatus("FACE_VERIFIED");
          return;
        }

        const nextStatus: WebcamStatus =
          faceCount === 0 ? "NO_FACE" : "MULTIPLE_FACES";
        setStatus(nextStatus);
        badStreak += 1;
        setNoFaceStreak(Math.min(3, badStreak));

        if (badStreak >= 3) {
          const wallNow = Date.now();
          if (wallNow - lastStrikeAt >= 5000) {
            lastStrikeAt = wallNow;
            badStreak = 0;
            setNoFaceStreak(0);
            if (nextStatus === "NO_FACE") {
              onViolationRef.current(
                "NO_FACE",
                "No face detected in webcam across 3 consecutive checks."
              );
            } else {
              onViolationRef.current(
                "MULTIPLE_FACES",
                `Multiple faces (${faceCount}) detected in webcam frame.`
              );
            }
          } else {
            badStreak = 0;
            setNoFaceStreak(0);
          }
        }
      };

      // Run initial check immediately once video + model are ready, then poll every 1200ms
      void runDetectionTick();
      intervalId = setInterval(() => {
        void runDetectionTick();
      }, DETECT_INTERVAL_MS);
    };

    void init();

    return cleanup;
  }, [active]);

  if (!active) return null;

  const badgeInfo = (() => {
    switch (status) {
      case "FACE_VERIFIED":
        return {
          bg: "bg-emerald-950/95 border-emerald-500 text-emerald-100",
          icon: (
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ),
          label: locale === "hi" ? "1 चेहरा सत्यापित" : "1 Face Detected",
        };
      case "NO_FACE":
        return {
          bg: "bg-amber-950/95 border-amber-400 text-amber-100",
          icon: (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          ),
          label:
            locale === "hi"
              ? `चेहरा नहीं (${noFaceStreak}/3)`
              : `No Face (${noFaceStreak}/3)`,
        };
      case "MULTIPLE_FACES":
        return {
          bg: "bg-red-950/95 border-red-400 text-red-100",
          icon: <Users className="w-3.5 h-3.5 text-red-300 shrink-0" />,
          label:
            locale === "hi"
              ? `एक से अधिक चेहरे (${faceCountReadout})`
              : `Multiple Faces (${faceCountReadout})`,
        };
      case "UNAVAILABLE":
        return {
          bg: "bg-slate-900/95 border-slate-600 text-slate-100",
          icon: <CameraOff className="w-3.5 h-3.5 text-slate-300 shrink-0" />,
          label:
            locale === "hi"
              ? "कैमरा अनुपलब्ध — केवल ब्राउज़र मोड"
              : "Camera Unavailable — Browser-Only Mode",
        };
      default:
        return {
          bg: "bg-slate-900/95 border-blue-400 text-blue-100",
          icon: (
            <Camera className="w-3.5 h-3.5 text-blue-300 shrink-0 animate-pulse" />
          ),
          label:
            locale === "hi"
              ? "फेस मॉडल लोड हो रहा है..."
              : "Loading Face Model...",
        };
    }
  })();

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-2xl border px-3 py-2.5 shadow-xl backdrop-blur-sm ${badgeInfo.bg}`}
    >
      {status !== "UNAVAILABLE" && (
        <div className="relative w-24 h-[72px] rounded-lg overflow-hidden bg-black border border-white/20 shrink-0">
          <video
            ref={videoRef}
            muted
            playsInline
            autoPlay
            className="w-full h-full object-cover -scale-x-100"
          />
          <canvas
            ref={overlayCanvasRef}
            width={CAPTURE_WIDTH}
            height={CAPTURE_HEIGHT}
            className="absolute inset-0 w-full h-full pointer-events-none -scale-x-100"
          />
          <span
            className={`absolute top-1 right-1 w-2 h-2 rounded-full ${
              status === "FACE_VERIFIED"
                ? "bg-emerald-400"
                : status === "LOADING"
                ? "bg-blue-400 animate-pulse"
                : "bg-red-400 animate-ping"
            }`}
          />
        </div>
      )}
      <div className="min-w-0 pr-1">
        <div className="flex items-center gap-1.5 text-xs font-bold leading-tight">
          {badgeInfo.icon}
          <span className="truncate max-w-[200px]">{badgeInfo.label}</span>
        </div>
        <div className="text-[10px] text-white/75 mt-0.5 max-w-[200px] truncate">
          {errorReason
            ? errorReason
            : locale === "hi"
            ? "ऑन-डिवाइस Edge ML • कोई वीडियो अपलोड नहीं"
            : "On-device Edge ML • 0 frames uploaded"}
        </div>
      </div>
    </div>
  );
}
