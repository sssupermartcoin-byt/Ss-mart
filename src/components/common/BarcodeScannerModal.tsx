import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CameraOff,
  X,
  RefreshCw,
  Flashlight,
  FlashlightOff,
  Keyboard,
  Barcode,
  QrCode,
  CheckCircle2,
  Upload,
  ExternalLink,
  Lock,
  HelpCircle,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';

const CAMERA_PERMISSION_GRANTED_KEY = 'ss_qr_camera_permission_granted';
const CAMERA_PERMISSION_COOKIE = 'ss_qr_cam_allowed';
const CAMERA_DEVICE_KEY_PREFIX = 'ss_qr_camera_device_';

// Module-level persistent stream cache so reopening the QR scanner never re-prompts
// for camera permission during the session (crucial for iOS Safari & mobile WebViews).
let persistentCameraStream: MediaStream | null = null;
let persistentStreamFacingMode: 'environment' | 'user' | null = null;

function isStreamLive(stream: MediaStream | null): stream is MediaStream {
  if (!stream || !stream.active) return false;
  const tracks = stream.getVideoTracks();
  return tracks.length > 0 && tracks.some((t) => t.readyState === 'live');
}

function releasePersistentCameraStream(): void {
  if (persistentCameraStream) {
    try {
      persistentCameraStream.getTracks().forEach((track) => track.stop());
    } catch {
      // ignore
    }
    persistentCameraStream = null;
    persistentStreamFacingMode = null;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', releasePersistentCameraStream);
  window.addEventListener('beforeunload', releasePersistentCameraStream);
}

function getStoredCameraPermissionGranted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (localStorage.getItem(CAMERA_PERMISSION_GRANTED_KEY) === 'true') {
      return true;
    }
  } catch {
    // ignore storage errors
  }
  try {
    return document.cookie.split(';').some((c) => c.trim().startsWith(`${CAMERA_PERMISSION_COOKIE}=1`));
  } catch {
    return false;
  }
}

function setStoredCameraPermissionGranted(granted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (granted) {
      localStorage.setItem(CAMERA_PERMISSION_GRANTED_KEY, 'true');
    } else {
      localStorage.removeItem(CAMERA_PERMISSION_GRANTED_KEY);
    }
  } catch {
    // ignore storage errors
  }
  try {
    if (granted) {
      document.cookie = `${CAMERA_PERMISSION_COOKIE}=1; max-age=31536000; path=/; SameSite=Lax`;
    } else {
      document.cookie = `${CAMERA_PERMISSION_COOKIE}=; max-age=0; path=/; SameSite=Lax`;
    }
  } catch {
    // ignore cookie errors
  }
}

function getStoredCameraDeviceId(mode: 'environment' | 'user'): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(`${CAMERA_DEVICE_KEY_PREFIX}${mode}`);
  } catch {
    return null;
  }
}

function setStoredCameraDeviceId(mode: 'environment' | 'user', deviceId?: string): void {
  if (typeof window === 'undefined' || !deviceId) return;
  try {
    localStorage.setItem(`${CAMERA_DEVICE_KEY_PREFIX}${mode}`, deviceId);
  } catch {
    // ignore
  }
}

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (barcode: string) => void;
  title?: string;
  subtitle?: string;
  placeholder?: string;
  isQRMode?: boolean;
  scanOnly?: boolean;
  includeMemberQuickSamples?: boolean;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  title = 'Barcode & QR Scanner (பார்கோடு ஸ்கேனர்)',
  subtitle = 'Point camera at product barcode or bill code (பொருளின் பார்கோடை ஸ்கேன் செய்யவும்)',
  placeholder = 'Enter 13-digit EAN / Barcode / Bill Number',
  isQRMode = false,
  scanOnly,
  includeMemberQuickSamples = false
}) => {
  const isScanOnly = scanOnly ?? isQRMode;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameId = useRef<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isPermissionDenied, setIsPermissionDenied] = useState(false);
  const [showPermissionGuide, setShowPermissionGuide] = useState(false);
  const [guideTab, setGuideTab] = useState<'android' | 'iphone' | 'desktop'>('android');
  const [permissionStatus, setPermissionStatus] = useState<'prompt' | 'granted' | 'denied' | 'unknown'>('unknown');

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchOn, setTorchOn] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [needsPermissionPrompt, setNeedsPermissionPrompt] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const directCameraInputRef = useRef<HTMLInputElement | null>(null);
  const isStartingCameraRef = useRef(false);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  // Audio beep feedback synthesizer
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, audioCtx.currentTime); // 1.2 kHz crisp checkout beep
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.12);
    } catch {
      // Audio context might be restricted before user gesture
    }
  };

  // Hardware USB Barcode Gun Listener (keyboard wedge)
  useEffect(() => {
    if (!isOpen) return;

    let buffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is currently typing in an input field
      if ((e.target as HTMLElement).tagName === 'INPUT') return;

      const currentTime = Date.now();
      if (currentTime - lastKeyTime > 200) {
        buffer = ''; // timeout between keystrokes resets buffer
      }
      lastKeyTime = currentTime;

      if (e.key === 'Enter') {
        if (buffer.length >= 3) {
          e.preventDefault();
          handleScannedCode(buffer.trim());
          buffer = '';
        }
      } else if (e.key.length === 1) {
        buffer += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleScannedCode = (code: string) => {
    if (!code) return;
    playBeep();
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate([100, 50, 100]);
      } catch {
        // ignore
      }
    }
    setLastScanned(code);
    setTimeout(() => {
      onScanSuccess(code);
      onClose();
    }, 450);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    setCameraError(null);

    try {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        if (!ctx) {
          setIsProcessingFile(false);
          setCameraError('Unable to process image context.');
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth'
        });

        setIsProcessingFile(false);

        if (code && code.data && code.data.trim()) {
          handleScannedCode(code.data.trim());
        } else {
          setCameraError('Could not detect a clear QR Code in the selected image. Please ensure the QR code is clearly lit and in focus, or type the bill number.');
          setShowManualInput(true);
        }
      };

      img.onerror = () => {
        setIsProcessingFile(false);
        setCameraError('Could not load the selected image file.');
      };

      img.src = objectUrl;
    } catch {
      setIsProcessingFile(false);
      setCameraError('Error reading image file.');
    }
  };

  // Attach an active MediaStream to the video element and begin scanning immediately
  const attachStreamToVideo = async (stream: MediaStream) => {
    streamRef.current = stream;
    const track = stream.getVideoTracks()[0];
    const settings = track?.getSettings?.();
    if (settings?.deviceId) {
      setStoredCameraDeviceId(facingMode, settings.deviceId);
    }

    if (videoRef.current) {
      if (videoRef.current.srcObject !== stream) {
        videoRef.current.srcObject = stream;
      }
      videoRef.current.setAttribute('playsinline', 'true');
      try {
        await videoRef.current.play();
      } catch {
        // Ignore autoplay interruption when modal closes quickly
      }
      if (!isOpenRef.current) return;
      setCameraActive(true);
      setIsPermissionDenied(false);
      setShowPermissionGuide(false);
      setNeedsPermissionPrompt(false);

      // Check torch capabilities
      const capabilities = track?.getCapabilities?.() as { torch?: boolean } | undefined;
      setHasTorch(Boolean(capabilities && capabilities.torch));

      // Start scanning loop
      startScanningLoop();
    }
  };

  // Camera permission check & instant reuse once allowed once
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setNeedsPermissionPrompt(false);
      return;
    }

    let cancelled = false;
    let permObj: PermissionStatus | null = null;

    const bootstrapCamera = async () => {
      // FAST PATH: Reuse live cached camera stream immediately (ZERO permission prompt!)
      if (isStreamLive(persistentCameraStream) && persistentStreamFacingMode === facingMode) {
        setStoredCameraPermissionGranted(true);
        setPermissionStatus('granted');
        setNeedsPermissionPrompt(false);
        setIsPermissionDenied(false);
        setCameraError(null);
        await attachStreamToVideo(persistentCameraStream);
        return;
      }

      let browserState: 'prompt' | 'granted' | 'denied' | 'unknown' = 'unknown';

      if (navigator.permissions && navigator.permissions.query) {
        try {
          permObj = await navigator.permissions.query({ name: 'camera' as PermissionName });
          if (cancelled) return;
          browserState = permObj.state as 'prompt' | 'granted' | 'denied';
          setPermissionStatus(browserState);

          if (browserState === 'granted') {
            setStoredCameraPermissionGranted(true);
            setIsPermissionDenied(false);
            setShowPermissionGuide(false);
          } else if (browserState === 'denied') {
            setStoredCameraPermissionGranted(false);
            setIsPermissionDenied(true);
            if (!isScanOnly) setShowPermissionGuide(true);
          }

          permObj.onchange = () => {
            if (cancelled || !permObj) return;
            const nextState = permObj.state as 'prompt' | 'granted' | 'denied';
            setPermissionStatus(nextState);
            if (nextState === 'granted') {
              setStoredCameraPermissionGranted(true);
              setIsPermissionDenied(false);
              setShowPermissionGuide(false);
              setNeedsPermissionPrompt(false);
              if (!streamRef.current && !isStartingCameraRef.current) {
                startCamera();
              }
            } else if (nextState === 'denied') {
              setStoredCameraPermissionGranted(false);
              setIsPermissionDenied(true);
              if (!isScanOnly) setShowPermissionGuide(true);
            }
          };
        } catch {
          // Permissions API camera query not supported (e.g. Safari/iOS)
        }
      }

      // Secondary check via enumerateDevices: non-empty videoinput labels indicate active browser permission
      let hasLabeledCamera = false;
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          if (cancelled) return;
          hasLabeledCamera = devices.some(
            (d) => d.kind === 'videoinput' && Boolean(d.label && d.label.trim().length > 0)
          );
          if (hasLabeledCamera) {
            setStoredCameraPermissionGranted(true);
          }
        } catch {
          // ignore
        }
      }

      if (cancelled) return;

      const savedAllowed = getStoredCameraPermissionGranted();

      if (browserState === 'denied') {
        setNeedsPermissionPrompt(false);
        setIsPermissionDenied(true);
        setCameraError(
          isScanOnly
            ? 'Camera access is blocked. Allow camera permission in browser settings and tap Retry Camera.'
            : 'Camera permission was denied or blocked. Follow the steps below to enable camera access in your browser.'
        );
        return;
      }

      // Once allowed one time (or granted by browser), skip permission step and open camera immediately
      if (browserState === 'granted' || hasLabeledCamera || savedAllowed) {
        setNeedsPermissionPrompt(false);
        startCamera();
      } else {
        setNeedsPermissionPrompt(true);
      }
    };

    bootstrapCamera();

    return () => {
      cancelled = true;
      if (permObj) {
        permObj.onchange = null;
      }
      stopCamera();
    };
  }, [isOpen, facingMode, isScanOnly]);

  const requestCameraStream = async (mode: 'environment' | 'user'): Promise<MediaStream> => {
    const preferredDeviceId = getStoredCameraDeviceId(mode);

    // Single clean constraint request (avoids chained multi-prompt requests)
    const videoConstraints: MediaTrackConstraints = preferredDeviceId
      ? {
          deviceId: { ideal: preferredDeviceId },
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      : {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        };

    try {
      return await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false
      });
    } catch (err: unknown) {
      const error = err as Error;
      if (error.name === 'OverconstrainedError' || error.name === 'ConstraintNotSatisfiedError') {
        return await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });
      }
      throw err;
    }
  };

  const startCamera = async (forceNewStream = false) => {
    if (isStartingCameraRef.current) return;
    isStartingCameraRef.current = true;
    setCameraError(null);
    setIsPermissionDenied(false);
    setNeedsPermissionPrompt(false);
    setCameraActive(false);

    try {
      // Reuse warm persistent stream whenever still live and same facing mode
      if (
        !forceNewStream &&
        isStreamLive(persistentCameraStream) &&
        persistentStreamFacingMode === facingMode
      ) {
        setStoredCameraPermissionGranted(true);
        setPermissionStatus('granted');
        await attachStreamToVideo(persistentCameraStream);
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          isScanOnly
            ? 'Camera is not available in this browser.'
            : 'Camera API is not supported in this browser. Please use manual entry or snap a photo.'
        );
        if (!isScanOnly) setShowManualInput(true);
        return;
      }

      // Stop old stream only when explicitly switching facing mode or recreating dead stream
      if (persistentCameraStream && persistentStreamFacingMode !== facingMode) {
        releasePersistentCameraStream();
      }

      const stream = await requestCameraStream(facingMode);

      // Save globally so future scanner opens reuse it instantly without prompting again
      persistentCameraStream = stream;
      persistentStreamFacingMode = facingMode;

      // Remember granted camera permission permanently in localStorage + cookie
      setStoredCameraPermissionGranted(true);
      setPermissionStatus('granted');

      if (!isOpenRef.current) {
        return;
      }

      await attachStreamToVideo(stream);
    } catch (err: unknown) {
      const error = err as Error;
      const isDenied =
        error.name === 'NotAllowedError' ||
        error.name === 'PermissionDeniedError' ||
        error.name === 'SecurityError';

      if (isDenied) {
        // Only clear saved flag if browser Permission API explicitly says denied
        if (permissionStatus === 'denied') {
          setStoredCameraPermissionGranted(false);
        }
        setPermissionStatus('denied');
        setIsPermissionDenied(true);
        if (!isScanOnly) setShowPermissionGuide(true);
        setCameraError(
          isScanOnly
            ? 'Camera access is blocked. Allow camera permission in browser settings (Site settings -> Camera -> Allow) once, then tap Retry Camera.'
            : 'Camera permission was denied or blocked. Follow the steps below to enable camera access in your browser.'
        );
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        setCameraError(
          isScanOnly
            ? 'No camera detected on this device.'
            : 'No camera found on this device. You can snap a photo or enter the bill number manually.'
        );
      } else {
        setCameraError(
          isScanOnly
            ? 'Unable to start camera stream. Tap Retry Camera.'
            : 'Unable to start camera stream. You can snap a photo directly or enter bill number manually.'
        );
      }
      if (!isScanOnly) setShowManualInput(true);
    } finally {
      isStartingCameraRef.current = false;
    }
  };

  const stopCamera = (hardStop = false) => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      } catch {
        // ignore
      }
    }
    if (hardStop) {
      releasePersistentCameraStream();
      streamRef.current = null;
    } else {
      // Keep persistentCameraStream alive in the background so next open is instant with ZERO permission prompt
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const toggleTorch = async () => {
    if (!streamRef.current || !hasTorch) return;
    const track = streamRef.current.getVideoTracks()[0];
    try {
      const nextTorch = !torchOn;
      await (track as unknown as { applyConstraints: (c: unknown) => Promise<void> }).applyConstraints({
        advanced: [{ torch: nextTorch }]
      });
      setTorchOn(nextTorch);
    } catch {
      // ignore
    }
  };

  const toggleCameraFacing = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // Barcode and QR Detection loop using BarcodeDetector API and jsQR canvas fallback
  const startScanningLoop = () => {
    // Check if BarcodeDetector API exists
    const BarcodeDetectorClass = (window as unknown as {
      BarcodeDetector?: new (options?: { formats: string[] }) => {
        detect: (image: ImageBitmapSource) => Promise<Array<{ rawValue: string }>>;
      };
    }).BarcodeDetector;

    let detector: { detect: (image: ImageBitmapSource) => Promise<Array<{ rawValue: string }>> } | null = null;
    if (BarcodeDetectorClass) {
      try {
        detector = new BarcodeDetectorClass({
          formats: ['qr_code', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39']
        });
      } catch {
        detector = null;
      }
    }

    // Offscreen canvas for frame extraction and jsQR decoding
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let lastJsQrCheck = 0;

    const scan = async () => {
      if (!videoRef.current || videoRef.current.readyState < 2) {
        animationFrameId.current = requestAnimationFrame(scan);
        return;
      }

      const video = videoRef.current;

      // 1. Try native BarcodeDetector if available
      if (detector) {
        try {
          const barcodes = await detector.detect(video);
          if (barcodes.length > 0 && barcodes[0].rawValue) {
            handleScannedCode(barcodes[0].rawValue);
            return;
          }
        } catch {
          // ignore detection frame errors
        }
      }

      // 2. Run jsQR canvas scan (throttled every ~70ms for high performance)
      const now = performance.now();
      if (ctx && video.videoWidth > 0 && video.videoHeight > 0 && now - lastJsQrCheck > 70) {
        lastJsQrCheck = now;
        try {
          const maxDim = 800;
          const scale = video.videoWidth > maxDim ? maxDim / video.videoWidth : 1;
          const w = Math.floor(video.videoWidth * scale);
          const h = Math.floor(video.videoHeight * scale);

          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }

          ctx.drawImage(video, 0, 0, w, h);
          const imageData = ctx.getImageData(0, 0, w, h);
          const qr = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'attemptBoth'
          });

          if (qr && qr.data && qr.data.trim()) {
            handleScannedCode(qr.data.trim());
            return;
          }

          // Center-crop pass for small receipt QR codes inside viewfinder
          if (w > 240 && h > 240) {
            const cropSize = Math.floor(Math.min(w, h) * 0.7);
            const cropX = Math.floor((w - cropSize) / 2);
            const cropY = Math.floor((h - cropSize) / 2);
            const centerData = ctx.getImageData(cropX, cropY, cropSize, cropSize);
            const centerQr = jsQR(centerData.data, centerData.width, centerData.height, {
              inversionAttempts: 'attemptBoth'
            });
            if (centerQr && centerQr.data && centerQr.data.trim()) {
              handleScannedCode(centerQr.data.trim());
              return;
            }
          }
        } catch {
          // ignore frame processing error
        }
      }

      animationFrameId.current = requestAnimationFrame(scan);
    };

    animationFrameId.current = requestAnimationFrame(scan);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      handleScannedCode(manualCode.trim());
    }
  };

  const openAppInNewTab = () => {
    window.open(window.location.href, '_blank');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-white relative flex flex-col max-h-[92vh]">
        {/* Hidden File Inputs for Gallery Upload & Direct Camera Snap (Barcode mode only) */}
        {!isScanOnly && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <input
              ref={directCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="hidden"
            />
          </>
        )}

        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E6007E]/20 text-[#E6007E] flex items-center justify-center font-bold">
              {isQRMode ? <QrCode className="w-5 h-5" /> : <Barcode className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-sm font-black text-white">{title}</h3>
              <p className="text-[11px] text-slate-400 font-medium">{subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {!isScanOnly && (
              <button
                type="button"
                onClick={() => setShowPermissionGuide(!showPermissionGuide)}
                className={`p-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer ${
                  showPermissionGuide
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
                title="Camera Permission Help (அனுமதி உதவி)"
              >
                <HelpCircle className="w-4 h-4" />
                <span className="hidden sm:inline text-[11px]">Permission Help</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Close scanner"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Viewfinder */}
        <div className="relative aspect-4/3 sm:aspect-1 min-h-[300px] bg-black flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            className={`absolute inset-0 w-full h-full object-cover ${cameraActive ? 'opacity-100' : 'opacity-0'}`}
            playsInline
            muted
          />

          {/* Active Scanner Visual Overlay (Corner Brackets & Laser Line) */}
          {cameraActive && !isPermissionDenied && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-8">
              <div className="relative w-56 h-48 sm:w-64 sm:h-56 border-2 border-dashed border-[#E6007E]/60 rounded-2xl flex items-center justify-center shadow-2xl">
                {/* Corner Accents */}
                <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-[#E6007E] rounded-tl-lg" />
                <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-[#E6007E] rounded-tr-lg" />
                <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-[#E6007E] rounded-bl-lg" />
                <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-[#E6007E] rounded-br-lg" />

                {/* Animated Laser Beam */}
                <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-[#E6007E] to-transparent shadow-[0_0_12px_#E6007E] animate-pulse" />

                {/* Scanned Badge */}
                {lastScanned && (
                  <div className="absolute inset-0 bg-emerald-950/90 rounded-2xl flex flex-col items-center justify-center p-3 animate-fadeIn">
                    <CheckCircle2 className="w-10 h-10 text-emerald-400 animate-bounce" />
                    <span className="text-xs font-black text-white mt-2 font-mono">
                      Scanned
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SCAN-ONLY MODE CAMERA PERMISSION / FALLBACK */}
          {isScanOnly && !cameraActive && (
            <div className="absolute inset-0 bg-slate-950/95 p-6 flex flex-col items-center justify-center text-center z-30 space-y-4">
              {needsPermissionPrompt && !cameraError && !isPermissionDenied ? (
                <>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5 max-w-xs">
                    <h4 className="text-sm font-black text-white">
                      Allow Camera Permission (கேமரா அனுமதி)
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Allow camera once — next time QR scanner opens directly without asking again.
                    </p>
                  </div>
                  <button
                    type="button"
                    id="btn-allow-qr-camera-once"
                    onClick={() => startCamera()}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E6007E] hover:bg-[#c8006e] text-xs font-black text-white flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 shadow-lg shadow-pink-950/40"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Allow Camera &amp; Start Scan</span>
                  </button>
                </>
              ) : cameraError || isPermissionDenied ? (
                <>
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                    <CameraOff className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 max-w-xs">
                    <h4 className="text-sm font-black text-white">Camera Permission Needed</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {cameraError || 'Allow camera access to scan QR code.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    id="btn-retry-qr-camera"
                    onClick={() => startCamera(true)}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E6007E] hover:bg-[#c8006e] text-xs font-black text-white flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Retry Camera</span>
                  </button>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2.5 text-slate-300">
                  <Camera className="w-8 h-8 text-[#E6007E] animate-pulse" />
                  <p className="text-xs font-bold">Opening Camera...</p>
                </div>
              )}
            </div>
          )}

          {/* PERMISSION DENIED OR HELP SCREEN (BARCODE MODE ONLY) */}
          {!isScanOnly && (isPermissionDenied || showPermissionGuide || !cameraActive) && (
            <div className="absolute inset-0 bg-slate-900/95 p-4 sm:p-6 overflow-y-auto flex flex-col items-center justify-start text-center z-30">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-2.5 border border-amber-500/30">
                <ShieldAlert className="w-6 h-6" />
              </div>

              <h4 className="text-sm sm:text-base font-black text-white mb-1">
                Camera Permission Needed (கேமரா அனுமதி தேவை)
              </h4>
              <p className="text-xs text-slate-300 max-w-sm mb-4 leading-relaxed">
                Browser security requires permission to use your camera. You can allow camera access or use the direct camera snap below.
              </p>

              {/* Instant 1-Tap Fallbacks: Direct Camera Snap & Photo Upload */}
              <div className="w-full max-w-sm grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => directCameraInputRef.current?.click()}
                  className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/40 active:scale-95 transition-all cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Direct Camera Snap</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 hover:text-white font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#E6007E]" />
                  <span>Upload Receipt Photo</span>
                </button>
              </div>

              {/* HOW TO GIVE CAMERA PERMISSION GUIDE TABS */}
              <div className="w-full max-w-sm bg-slate-950/60 border border-slate-800 rounded-2xl p-3 text-left mb-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2.5">
                  <span className="text-[11px] font-black uppercase text-amber-400 tracking-wider flex items-center gap-1.5">
                    <Lock className="w-3 h-3" />
                    <span>How to Allow Camera Permission:</span>
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setGuideTab('android')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                        guideTab === 'android' ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      Android/Chrome
                    </button>
                    <button
                      type="button"
                      onClick={() => setGuideTab('iphone')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                        guideTab === 'iphone' ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      iPhone/Safari
                    </button>
                    <button
                      type="button"
                      onClick={() => setGuideTab('desktop')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                        guideTab === 'desktop' ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      PC/Mac
                    </button>
                  </div>
                </div>

                {guideTab === 'android' && (
                  <ol className="text-[11px] text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>Look at the website address bar at the top of Chrome.</li>
                    <li>
                      Tap the <strong className="text-white">Lock / Settings</strong> icon next to the URL.
                    </li>
                    <li>
                      Tap <strong className="text-white">Permissions -&gt; Camera</strong> and select{' '}
                      <strong className="text-emerald-400">Allow</strong>.
                    </li>
                    <li>
                      Tap <strong className="text-amber-300">&quot;Request / Retry Camera Access&quot;</strong> below.
                    </li>
                  </ol>
                )}

                {guideTab === 'iphone' && (
                  <ol className="text-[11px] text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>
                      Tap the <strong className="text-white">&quot;aA&quot;</strong> or settings icon in Safari address bar.
                    </li>
                    <li>
                      Select <strong className="text-white">Website Settings</strong>.
                    </li>
                    <li>
                      Tap <strong className="text-white">Camera</strong> and switch to{' '}
                      <strong className="text-emerald-400">Allow</strong>.
                    </li>
                    <li>Refresh the page and reopen scanner.</li>
                  </ol>
                )}

                {guideTab === 'desktop' && (
                  <ol className="text-[11px] text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>
                      Click the <strong className="text-white">Lock / Settings</strong> icon left of the website URL.
                    </li>
                    <li>
                      Toggle <strong className="text-emerald-400">Camera: ON (Allowed)</strong>.
                    </li>
                    <li>
                      Click <strong className="text-amber-300">&quot;Request / Retry Camera Access&quot;</strong> below.
                    </li>
                  </ol>
                )}
              </div>

              {/* Action Buttons: Request Permission & Open in Full Window */}
              <div className="flex flex-col sm:flex-row items-center gap-2 w-full max-w-sm">
                <button
                  type="button"
                  onClick={() => startCamera(true)}
                  className="w-full flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#E6007E] to-pink-600 hover:from-[#d00072] hover:to-pink-500 text-xs font-black text-white shadow-lg shadow-fuchsia-900/50 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Request / Retry Camera Access</span>
                </button>

                {isInIframe && (
                  <button
                    type="button"
                    onClick={openAppInNewTab}
                    className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-700 cursor-pointer"
                    title="Open app in a full browser tab to easily grant camera access"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Open in Full Tab</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Top Controls Overlay (Active when camera is running) */}
          {cameraActive && (
            <div className="absolute top-3 right-3 flex items-center gap-2 z-20">
              {hasTorch && (
                <button
                  type="button"
                  onClick={toggleTorch}
                  className={`p-2 rounded-xl backdrop-blur-md text-xs font-bold transition-all cursor-pointer ${
                    torchOn ? 'bg-amber-500 text-black' : 'bg-black/50 text-white hover:bg-black/70'
                  }`}
                  title="Toggle Torch / Flashlight"
                >
                  {torchOn ? <Flashlight className="w-4 h-4" /> : <FlashlightOff className="w-4 h-4" />}
                </button>
              )}

              <button
                type="button"
                onClick={toggleCameraFacing}
                className="p-2 rounded-xl bg-black/50 hover:bg-black/70 backdrop-blur-md text-white text-xs font-bold transition-all cursor-pointer"
                title="Flip Camera (Front/Back)"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Bottom Bar */}
        {isScanOnly ? (
          <div className="px-4 py-3.5 bg-slate-900 border-t border-slate-800 shrink-0 text-center">
            <p className="text-xs font-semibold text-slate-300">
              Point camera at QR code to scan automatically (QR குறியீட்டை கேமராவில் காட்டவும்)
            </p>
          </div>
        ) : (
          <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-3 shrink-0">
            {/* Action Row */}
            <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => directCameraInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-200 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Open device camera directly to take receipt photo"
                >
                  <Camera className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Snap Camera</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isProcessingFile}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
                  title="Upload or pick a photo of receipt from your gallery"
                >
                  <Upload className="w-3.5 h-3.5 text-[#E6007E]" />
                  <span>{isProcessingFile ? 'Scanning...' : 'Upload Photo'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-[11px] hidden sm:inline">
                  Auto-detecting barcode
                </span>

                <button
                  type="button"
                  onClick={() => setShowManualInput(!showManualInput)}
                  className="text-[#E6007E] hover:underline font-bold flex items-center gap-1 cursor-pointer text-xs"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>{showManualInput ? 'Hide Manual' : 'Type Code'}</span>
                </button>
              </div>
            </div>

            {/* Manual Input Fallback Form */}
            {showManualInput && (
              <form onSubmit={handleManualSubmit} className="flex gap-2 pt-1">
                <input
                  type="text"
                  autoFocus
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder={placeholder}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-xs font-bold focus:outline-hidden focus:border-[#E6007E]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#E6007E] hover:bg-[#d00072] text-white text-xs font-black transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </form>
            )}

            <p className="text-[10px] text-slate-400 text-center">
              Point phone camera at the barcode. Number will automatically be recognized and loaded.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
