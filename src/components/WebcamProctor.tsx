"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, ShieldCheck, Users, AlertTriangle } from "lucide-react";

export type WebcamStatus =
  | "INITIALIZING"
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

const WASM_CDN_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";
const FACE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";

export function WebcamProctor({
  active,
  locale,
  onViolation,
  onInfo,
  onWebcamActiveChange,
}: WebcamProctorProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onViolationRef = useRef(onViolation);
  const onInfoRef = useRef(onInfo);
  const onWebcamActiveChangeRef = useRef(onWebcamActiveChange);

  onViolationRef.current = onViolation;
  onInfoRef.current = onInfo;
  onWebcamActiveChangeRef.current = onWebcamActiveChange;

  const [status, setStatus] = useState<WebcamStatus>("INITIALIZING");

  useEffect(() => {
    if (!active) {
      onWebcamActiveChangeRef.current?.(false);
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let detector: { detectForVideo: (v: HTMLVideoElement, ts: number) => { detections: unknown[] }; close: () => void } | null = null;
    let badStreak = 0;
    let lastStrikeAt = 0;
    let lastTimestamp = 0;
    let infoLogged = false;

    const cleanup = () => {
      cancelled = true;
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      if (detector) {
        try {
          detector.close();
        } catch {
          // Ignore close errors if WASM already disposed
        }
        detector = null;
      }
      onWebcamActiveChangeRef.current?.(false);
    };

    const handleUnavailable = (reason: string) => {
      if (cancelled) return;
      setStatus("UNAVAILABLE");
      onWebcamActiveChangeRef.current?.(false);
      if (!infoLogged) {
        infoLogged = true;
        onInfoRef.current?.("CAMERA_UNAVAILABLE", reason);
      }
    };

    const init = async () => {
      if (
        typeof window === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        handleUnavailable(
          "Camera unavailable — running browser-only proctoring mode."
        );
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: "user" },
          audio: false,
        });
      } catch {
        handleUnavailable(
          "Camera permission denied or no webcam found — browser-only proctoring active."
        );
        return;
      }

      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch {
          // Autoplay may resolve silently when muted+playsInline
        }
      }

      try {
        const vision = await import("@mediapipe/tasks-vision");
        if (cancelled) return;
        const filesetResolver = await vision.FilesetResolver.forVisionTasks(
          WASM_CDN_URL
        );
        if (cancelled) return;

        detector = await vision.FaceDetector.createFromOptions(filesetResolver, {
          baseOptions: {
            modelAssetPath: FACE_MODEL_URL,
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          minDetectionConfidence: 0.5,
        });

        if (cancelled) {
          detector.close();
          detector = null;
          return;
        }
      } catch {
        if (stream) {
          stream.getTracks().forEach((t) => t.stop());
          stream = null;
        }
        handleUnavailable(
          "On-device face model unavailable — browser-only proctoring active."
        );
        return;
      }

      setStatus("FACE_VERIFIED");
      onWebcamActiveChangeRef.current?.(true);

      // Run MediaPipe face detection at 1500ms intervals to keep CPU minimal
      intervalId = setInterval(() => {
        if (cancelled || !detector || !videoRef.current) return;
        const video = videoRef.current;
        if (video.readyState < 2 || video.videoWidth === 0) return;

        const nowMs = Math.max(lastTimestamp + 1, Math.round(performance.now()));
        lastTimestamp = nowMs;

        try {
          const result = detector.detectForVideo(video, nowMs);
          const faceCount = result.detections?.length ?? 0;

          if (faceCount === 1) {
            badStreak = 0;
            setStatus("FACE_VERIFIED");
            return;
          }

          const nextStatus: WebcamStatus =
            faceCount === 0 ? "NO_FACE" : "MULTIPLE_FACES";
          setStatus(nextStatus);
          badStreak += 1;

          // Require 3 consecutive checks (~4.5s) before issuing a proctoring strike
          if (badStreak >= 3) {
            const wallNow = Date.now();
            if (wallNow - lastStrikeAt >= 5000) {
              lastStrikeAt = wallNow;
              badStreak = 0;
              if (nextStatus === "NO_FACE") {
                onViolationRef.current(
                  "NO_FACE",
                  "No face detected in webcam for ~4.5 seconds."
                );
              } else {
                onViolationRef.current(
                  "MULTIPLE_FACES",
                  `Multiple faces (${faceCount}) detected in webcam frame.`
                );
              }
            } else {
              badStreak = 0;
            }
          }
        } catch {
          // Ignore transient frame decode errors
        }
      }, 1500);
    };

    void init();

    return cleanup;
  }, [active]);

  if (!active) return null;

  const badgeInfo = (() => {
    switch (status) {
      case "FACE_VERIFIED":
        return {
          bg: "bg-emerald-950/90 border-emerald-500 text-emerald-100",
          icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
          label: locale === "hi" ? "चेहरा सत्यापित" : "Face Verified",
        };
      case "NO_FACE":
        return {
          bg: "bg-amber-950/90 border-amber-400 text-amber-100",
          icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />,
          label: locale === "hi" ? "चेहरा नहीं दिखा" : "No Face Detected",
        };
      case "MULTIPLE_FACES":
        return {
          bg: "bg-red-950/90 border-red-400 text-red-100",
          icon: <Users className="w-3.5 h-3.5 text-red-300 shrink-0" />,
          label: locale === "hi" ? "एक से अधिक चेहरे" : "Multiple Faces",
        };
      case "UNAVAILABLE":
        return {
          bg: "bg-slate-900/90 border-slate-600 text-slate-100",
          icon: <CameraOff className="w-3.5 h-3.5 text-slate-300 shrink-0" />,
          label:
            locale === "hi"
              ? "कैमरा अनुपलब्ध — केवल ब्राउज़र मोड"
              : "Camera Unavailable — Browser-Only Mode",
        };
      default:
        return {
          bg: "bg-slate-900/90 border-blue-400 text-blue-100",
          icon: <Camera className="w-3.5 h-3.5 text-blue-300 shrink-0 animate-pulse" />,
          label: locale === "hi" ? "प्रॉक्टर प्रारंभ..." : "Initializing Proctor...",
        };
    }
  })();

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 flex items-center gap-2.5 rounded-2xl border px-3 py-2 shadow-xl backdrop-blur-sm ${badgeInfo.bg}`}
    >
      {status !== "UNAVAILABLE" && (
        <div className="relative w-14 h-11 rounded-lg overflow-hidden bg-black border border-white/15 shrink-0">
          <video
            ref={videoRef}
            muted
            playsInline
            autoPlay
            className="w-full h-full object-cover -scale-x-100"
          />
          <span
            className={`absolute top-1 right-1 w-2 h-2 rounded-full ${
              status === "FACE_VERIFIED"
                ? "bg-emerald-400"
                : status === "INITIALIZING"
                ? "bg-blue-400 animate-pulse"
                : "bg-red-400 animate-ping"
            }`}
          />
        </div>
      )}
      <div className="min-w-0 pr-1">
        <div className="flex items-center gap-1.5 text-xs font-bold leading-tight">
          {badgeInfo.icon}
          <span className="truncate max-w-[190px]">{badgeInfo.label}</span>
        </div>
        <div className="text-[10px] text-white/70 mt-0.5">
          {locale === "hi"
            ? "ऑन-डिवाइस Edge ML • कोई वीडियो अपलोड नहीं"
            : "On-device Edge ML • 0 frames uploaded"}
        </div>
      </div>
    </div>
  );
}
