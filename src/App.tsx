/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Lock,
  Download,
  MessageSquare,
  AlertTriangle,
  ExternalLink,
  ShieldCheck,
  Check,
  Loader2,
  CornerDownRight,
  ChevronRight,
  ArrowLeft,
  Beaker,
  Eye,
  EyeOff,
  LogOut
} from "lucide-react";

import ThemeToggle from "./components/theme";
import PhoneCodeThrouver from "./components/phonecodethrouver";
import SecurityPlus from "./components/Security+";
import AnimatedSubsLabs from "./components/animatedsubslabs";
import { TiltCard, HapticAppleButton, triggerHaptic } from "./components/ThreeDHaptic";
import AdminControlPanel from "./components/AdminControlPanel";
import StudentFinderOS from "./components/StudentFinderOS";
import PremiumPayment from "./components/PremiumPayment";
import { supabase } from "./lib/supabase";

// Types
type Phase = "loading" | "login" | "selection" | "dashboard" | "lab" | "admin" | "updatePassword";

interface LightningBolt {
  angle: number;
  segments: number;
  width: number;
  life: number;
  seed: number;
}

const REVISION_VIDEOS = [
  {
    id: 1,
    title: "Revision 1 Video Box",
    sub: "Model Paper 01 Review",
    duration: "1h 45m",
    isLocked: false,
    badge: "Active feed",
    topics: ["Algebra", "Calculus", "Trigonometry", "Kinematics", "Statics"],
    description: "This model paper includes five comprehensive questions covering algebra, calculus, trigonometry, kinematics, and statics. The two-hour paper emphasizes rigorous problem-solving, requiring students to demonstrate proficiency in mathematical proofs, vector analysis, and kinematic graphing techniques."
  },
  {
    id: 2,
    title: "Revision 2 Box",
    sub: "Advanced Integration Systems",
    duration: "Soon",
    isLocked: true,
    badge: "Upcoming",
    topics: ["Calculus", "Differentiation", "Core Proofs"]
  },
  {
    id: 3,
    title: "Revision 3 Box",
    sub: "Coplanar Forces & Statics",
    duration: "Soon",
    isLocked: true,
    badge: "Upcoming",
    topics: ["Applied Maths", "Coplanar Vectors", "Equilibrium"]
  },
  {
    id: 4,
    title: "Revision 4 Box",
    sub: "Quadratic Equations Proofs",
    duration: "Soon",
    isLocked: true,
    badge: "Upcoming",
    topics: ["Pure Algebra", "Roots", "Factors"]
  },
  {
    id: 5,
    title: "Revision 5 Box",
    sub: "Linear Motion & Kinematics",
    duration: "Soon",
    isLocked: true,
    badge: "Upcoming",
    topics: ["Kinematics", "Gravity", "Graphs"]
  },
  {
    id: 6,
    title: "Revision 6 Box",
    sub: "Trigonometric Formulations",
    duration: "Soon",
    isLocked: true,
    badge: "Upcoming",
    topics: ["Trigonometry", "Identities", "Sine-Cosine"]
  }
];

export default function App() {
  // Global States
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [revisionVideos, setRevisionVideos] = useState<any[]>(REVISION_VIDEOS);
  const [phase, setPhase] = useState<Phase>("loading");
  const [hoveredVideo, setHoveredVideo] = useState<number | null>(null);
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(true);
  const [cursorPos, setCursorPos] = useState({ x: -100, y: -100 });
  const [isHoveringClickable, setIsHoveringClickable] = useState(false);
  const [blackoutActive, setBlackoutActive] = useState<boolean>(false);
  const [toast, setToast] = useState<{ show: boolean; msg: string }>({ show: false, msg: "" });
  const [debugInfo, setDebugInfo] = useState<string>("Checking session...");
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  // Phase 1 (Loading) States
  const [percentage, setPercentage] = useState<number>(0);
  const [loaderStatus, setLoaderStatus] = useState<string>("PORTAL INITIALIZING...");

  // Phase 2 (Login) States
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSignUp, setIsSignUp] = useState<boolean>(false);
  const [fullName, setFullName] = useState<string>("");
  const [whatsappNumber, setWhatsappNumber] = useState<string>("");
  const [examYear, setExamYear] = useState<"2027" | "2028">("2028");
  const [statusAlert, setStatusAlert] = useState<{
    show: boolean;
    isSuccess: boolean;
    text: string;
    emoji: string;
  }>({ show: false, isSuccess: true, text: "", emoji: "⚡" });
  const [reactionImage, setReactionImage] = useState<string>(
    "https://raw.githubusercontent.com/dulajbandara28-sketch/Rajans-Media-unit/main/Static.png"
  );

  // Phase 3 (Dashboard) States
  const DEFAULT_VIDEO_URL = "https://stream.vidhosting.in/videos/b128d277.mp4";
  const [activeVideoUrl, setActiveVideoUrl] = useState<string>(DEFAULT_VIDEO_URL);
  const [videoPlaying, setVideoPlaying] = useState<boolean>(false);
  const [videoCurrentTime, setVideoCurrentTime] = useState<number>(0);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoVolume, setVideoVolume] = useState<number>(0.8);
  const [videoMuted, setVideoMuted] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [secureBlackout, setSecureBlackout] = useState<boolean>(false);
  const [firstPlayHappened, setFirstPlayHappened] = useState<boolean>(false);
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Audio Context & Helper Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationContainerRef = useRef<HTMLDivElement | null>(null);
  const uiOverlayRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const desktopVideoRef = useRef<HTMLVideoElement | null>(null);
  const mobileVideoRef = useRef<HTMLVideoElement | null>(null);
  const videoWrapperRef = useRef<HTMLDivElement | null>(null);

  // ---------------------------------------------------------------------------
  // Dynamic Video Lobby Hydration
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (phase === "selection" && currentUser) {
      const loadCourses = async () => {
        // Fetch all courses
        const { data: courses } = await supabase.from('courses').select('*').order('id', { ascending: true });
        
        // Fetch enrollments for the current student
        const { data: enrollments } = await supabase
          .from('enrollments')
          .select('course_id')
          .eq('student_id', currentUser.id);

        const enrolledIds = new Set(enrollments?.map((e: any) => e.course_id) || []);

        if (courses) {
          const formatted = courses.map((c: any) => ({
            id: c.id,
            title: c.title || `Revision ${c.id} Box`,
            sub: c.sub || "Video Module",
            duration: c.duration || "1h 45m",
            isLocked: !isAdmin && !enrolledIds.has(c.id),
            badge: isAdmin || enrolledIds.has(c.id) ? "Active feed" : "Upcoming",
            topics: c.topics || ["Maths"],
            description: c.description || "Interactive learning module.",
            video_id: c.video_id,
            pdf_url: c.pdf_url || null,
            resource_type: c.resource_type || (c.pdf_url ? "pdf" : "video"),
            resource_url: c.resource_url || null,
            thumbnail_url: c.thumbnail_url || null
          }));
          setRevisionVideos(formatted);
        }
      };
      loadCourses();
    }
  }, [phase, currentUser, isAdmin]);

  // Sync videoRef to the correct video element based on screen size
  useEffect(() => {
    const syncVideoRef = () => {
      const isMobile = window.innerWidth < 1024; // lg breakpoint
      videoRef.current = isMobile ? mobileVideoRef.current : desktopVideoRef.current;
    };
    syncVideoRef();
    window.addEventListener('resize', syncVideoRef);
    return () => window.removeEventListener('resize', syncVideoRef);
  }, [phase]);

  // Force the video element to reload when the active video URL changes
  useEffect(() => {
    // Reload both video elements so they pick up the new src
    if (desktopVideoRef.current) desktopVideoRef.current.load();
    if (mobileVideoRef.current) mobileVideoRef.current.load();
    setVideoPlaying(false);
    setVideoCurrentTime(0);
    setVideoDuration(0);
  }, [activeVideoUrl]);

  // ---------------------------------------------------------------------------
  // Custom Elegant Toast Helper
  // ---------------------------------------------------------------------------
  const triggerToast = (msg: string) => {
    setToast({ show: true, msg });
    setTimeout(() => {
      setToast((prev) => (prev.msg === msg ? { ...prev, show: false } : prev));
    }, 3000);
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setPhase("login");
      setIsAdmin(false);
      triggerToast("Logged out successfully");
    } catch (error) {
      triggerToast("Error logging out");
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      triggerToast("Password updated successfully!");
      setPhase("selection");
    } catch (error: any) {
      triggerToast(error.message || "Error updating password");
    }
  };

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPhase("updatePassword");
      }
    });
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Vintage Comic Audio Synthesizer (Standard Web Audio API)
  // ---------------------------------------------------------------------------
  const playRetroSound = (type: "pop" | "login" | "type" | "fail") => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const audioCtx = new AudioCtx();
      
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === "pop") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(120, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(750, audioCtx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.14);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.14);
      } else if (type === "login") {
        const now = audioCtx.currentTime;
        [261.63, 329.63, 392.00, 523.25].forEach((freq, idx) => {
          const o = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          o.connect(g);
          g.connect(audioCtx.destination);
          o.type = "sawtooth";
          o.frequency.setValueAtTime(freq, now + idx * 0.08);
          g.gain.setValueAtTime(0.08, now + idx * 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.4);
          o.start(now + idx * 0.08);
          o.stop(now + idx * 0.08 + 0.4);
        });
      } else if (type === "type") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(400 + Math.random() * 300, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
      } else if (type === "fail") {
        const now = audioCtx.currentTime;
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.linearRampToValueAtTime(80, now + 0.35);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.35);
        osc.start();
        osc.stop(now + 0.35);
      }
    } catch (e) {
      // Audio permission safe block guard
    }
  };

  // ---------------------------------------------------------------------------
  // Phase 1 (Loading) Timer Control — with Session Persistence
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (phase !== "loading") return;

    const LOADING_DURATION_MS = 3000;
    const loadStages = [
      { limit: 20, text: "PORTAL INITIALIZING..." },
      { limit: 45, text: "PARSING ALGEBRA SYSTEM..." },
      { limit: 70, text: "RESOLVING CALCULUS GRAPH..." },
      { limit: 90, text: "POLISHING TRIGONOMETRY ENGINE..." },
      { limit: 100, text: "READY..." }
    ];

    // Check for existing Supabase session in parallel with loading animation
    let resolvedPhase: Phase | null = null;
    const sessionCheck = (async () => {
      try {
        setDebugInfo("Calling getSession()...");
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          setDebugInfo(`Session error: ${sessionError.message}`);
          return;
        }
        if (!session) {
          setDebugInfo("No session found (not logged in)");
          return;
        }
        setDebugInfo(`Session found: ${session.user?.email}. Checking admin...`);
        setCurrentUser(session.user);
        const { data: adminData, error: adminError } = await supabase
          .from('admins')
          .select('id')
          .eq('id', session.user.id)
          .single();
        if (adminError) {
          setDebugInfo(`Admin check error: ${adminError.message}. Going to selection.`);
          resolvedPhase = "selection";
        } else {
          setDebugInfo(`Admin found! Routing to admin panel.`);
          setIsAdmin(true);
          resolvedPhase = "admin";
        }
      } catch (err: any) {
        setDebugInfo(`Catch error: ${err?.message || err}`);
      }
    })();

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(Math.floor((elapsed / LOADING_DURATION_MS) * 100), 100);

      setPercentage(pct);

      const stage = loadStages.find((s) => pct <= s.limit);
      if (stage) setLoaderStatus(stage.text);

      if (pct >= 100) {
        clearInterval(interval);
        // Wait for both the animation AND session check to finish
        sessionCheck.then(() => {
          setTimeout(() => {
            setBlackoutActive(true);
            setTimeout(() => {
              setPhase(resolvedPhase || "login");
              setBlackoutActive(false);
            }, 1200);
          }, 500);
        });
      }
    }, 50);

    return () => clearInterval(interval);
  }, [phase]);

  // Mouse position tracker for Custom Interactive Cursor
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setCursorPos({ x: e.clientX, y: e.clientY });
      const target = e.target as HTMLElement;
      if (target) {
        const isInteractive = target.closest('button, a, input, select, [role="button"], .cursor-pointer');
        setIsHoveringClickable(!!isInteractive);
      }
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  // Image fallback helper
  const handleTeacherImageFallback = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.src = "https://placehold.co/800x1000/F8F5F1/0F0F11?text=Indika+Rathninda";
  };

  // ---------------------------------------------------------------------------
  // Phase 2 (Login Canvas & Comic Interactivity) Loop
  // ---------------------------------------------------------------------------
  const canvasStateRef = useRef({
    rotSpeed: 1.5,
    pulseIntensity: 0.4,
    sparkDensity: 2,
    dotsDensity: 20,
    rayCount: 32,
    centerX: 0,
    centerY: 0,
    targetCenterX: 0,
    targetCenterY: 0,
    rotation: 0,
    pulseOffset: 0,
    shaking: false,
    shakeTimer: 0,
    lightningBolts: [] as LightningBolt[]
  });

  const triggerInteractionExplosionRef = useRef<((x: number, y: number, text?: string) => void) | null>(null);

  useEffect(() => {
    if (phase !== "login") return;

    const canvas = canvasRef.current;
    const container = animationContainerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const state = canvasStateRef.current;

    const currentTheme = {
      bgInner: "#fff677",
      bgOuter: "#f57c00",
      rayInner: "#ffd54f",
      rayOuter: "#e65100",
      dotColor: "rgba(230, 81, 0, 0.45)",
      lightning: "#ffffff",
      palette: ["#ffeb3b", "#f44336", "#ff5722", "#ff9800"],
      words: [
        "Your learning session",
        "Calculus System",
        "∫ f(x) dx",
        "E = mc²",
        "Trigonometry",
        "dy/dx",
        "sin²θ + cos²θ = 1",
        "Q.E.D!",
        "Algebra Complete",
        "∑ xᵢ"
      ]
    };

    // Resize Handler
    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;

      if (state.centerX === 0) {
        state.centerX = rect.width / 2;
        state.centerY = rect.height / 2;
        state.targetCenterX = rect.width / 2;
        state.targetCenterY = rect.height / 2;
      }
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Mouse Activity MouseMove
    const onMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      state.targetCenterX = e.clientX - rect.left;
      state.targetCenterY = e.clientY - rect.top;
    };

    // Touch Activity TouchMove
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const rect = container.getBoundingClientRect();
        state.targetCenterX = e.touches[0].clientX - rect.left;
        state.targetCenterY = e.touches[0].clientY - rect.top;
      }
    };

    // Comic Floating words and stars generator
    const spawnComicWord = (x: number, y: number, text: string) => {
      const overlay = uiOverlayRef.current;
      if (!overlay) return;

      const el = document.createElement("div");
      el.className = "comic-text text-xl sm:text-2xl md:text-4xl font-black italic";
      el.innerText = text;

      const chosenColor = currentTheme.palette[Math.floor(Math.random() * currentTheme.palette.length)];
      el.style.color = chosenColor;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;

      overlay.appendChild(el);
      setTimeout(() => el.remove(), 700);
    };

    const spawnBurstParticles = (x: number, y: number) => {
      const overlay = uiOverlayRef.current;
      if (!overlay) return;

      const particleCount = 10 + Math.floor(Math.random() * 8);

      for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement("div");
        const isStar = Math.random() > 0.4;

        particle.className = "comic-star";
        particle.style.left = `${x}px`;
        particle.style.top = `${y}px`;

        const angle = Math.random() * Math.PI * 2;
        const distance = 60 + Math.random() * 110;
        const tx = Math.cos(angle) * distance;
        const ty = Math.sin(angle) * distance;

        particle.style.setProperty("--tx", `${tx}px`);
        particle.style.setProperty("--ty", `${ty}px`);
        particle.style.setProperty("--rot", `${(Math.random() - 0.5) * 720}deg`);

        const color = currentTheme.palette[Math.floor(Math.random() * currentTheme.palette.length)];

        if (isStar) {
          particle.innerHTML = `
            <svg style="width: 24px; height: 24px;" viewBox="0 0 24 24" fill="${color}" stroke="#000000" stroke-width="2.5">
              <path d="M12 .587l3.668 7.431 8.2 1.191-5.934 5.787 1.4 8.168L12 18.896l-7.334 3.857 1.4-8.168L.132 9.409l8.2-1.191L12 .587z"/>
            </svg>
          `;
        } else {
          const size = 8 + Math.random() * 12;
          particle.style.width = `${size}px`;
          particle.style.height = `${size}px`;
          particle.style.backgroundColor = color;
          particle.style.borderRadius = "50%";
          particle.style.border = "2px solid #000000";
        }

        overlay.appendChild(particle);
        setTimeout(() => particle.remove(), 800);
      }
    };

    const triggerScreenShake = (duration = 15) => {
      state.shaking = true;
      state.shakeTimer = duration;
    };

    const triggerInteractionExplosion = (x: number, y: number, customWord?: string) => {
      const word = customWord || currentTheme.words[Math.floor(Math.random() * currentTheme.words.length)];
      spawnComicWord(x, y, word);
      spawnBurstParticles(x, y);
      triggerScreenShake(14);
      playRetroSound("pop");
    };

    // Stating ref for external handles (login callback success explosions)
    triggerInteractionExplosionRef.current = triggerInteractionExplosion;

    const onClick = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      triggerInteractionExplosion(x, y);
    };

    container.addEventListener("mousemove", onMouseMove);
    container.addEventListener("touchmove", onTouchMove, { passive: true });
    container.addEventListener("click", onClick);

    // Render loop
    let lastTime = 0;
    let animFrameId = 0;

    const updateAndRender = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      // Easing center positions
      state.centerX += (state.targetCenterX - state.centerX) * 0.12;
      state.centerY += (state.targetCenterY - state.centerY) * 0.12;

      state.rotation += 0.005 * state.rotSpeed;
      state.pulseOffset = Math.sin(time * 0.008) * state.pulseIntensity;

      ctx.save();

      // Shake translation offset
      if (state.shaking && state.shakeTimer > 0) {
        const dx = (Math.random() - 0.5) * 10;
        const dy = (Math.random() - 0.5) * 10;
        ctx.translate(dx, dy);
        state.shakeTimer--;
        if (state.shakeTimer <= 0) state.shaking = false;
      }

      // Draw Base Radial Gradient
      const maxRadius = Math.max(canvas.width, canvas.height) * 1.2;
      const bgGrad = ctx.createRadialGradient(
        state.centerX, state.centerY, 10,
        state.centerX, state.centerY, maxRadius
      );
      bgGrad.addColorStop(0, currentTheme.bgInner);
      bgGrad.addColorStop(1, currentTheme.bgOuter);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Speed rays
      const { rayCount } = state;
      const angleStep = (Math.PI * 2) / rayCount;

      const rayGrad = ctx.createRadialGradient(
        state.centerX, state.centerY, 20,
        state.centerX, state.centerY, maxRadius
      );
      rayGrad.addColorStop(0, currentTheme.rayInner);
      rayGrad.addColorStop(0.7, currentTheme.rayInner);
      rayGrad.addColorStop(1, currentTheme.rayOuter);
      ctx.fillStyle = rayGrad;

      for (let i = 0; i < rayCount; i++) {
        const baseAngle = i * angleStep + state.rotation;
        const jitter = Math.sin(time * 0.005 + i * 2) * 0.03 * state.pulseIntensity;
        const angle1 = baseAngle + jitter;

        const widthFactor = 0.04 + Math.abs(Math.sin(time * 0.002 + i)) * 0.02 * state.pulseIntensity;
        const angle2 = angle1 + widthFactor;

        const lengthFactor = 0.95 + state.pulseOffset + Math.sin(time * 0.01 + i) * 0.05;
        const rayLength = maxRadius * lengthFactor;

        ctx.beginPath();
        ctx.moveTo(state.centerX, state.centerY);
        ctx.lineTo(state.centerX + Math.cos(angle1) * rayLength, state.centerY + Math.sin(angle1) * rayLength);
        ctx.lineTo(state.centerX + Math.cos(angle2) * rayLength, state.centerY + Math.sin(angle2) * rayLength);
        ctx.closePath();
        ctx.fill();
      }

      // Halftone points
      const spacing = state.dotsDensity;
      ctx.fillStyle = currentTheme.dotColor;

      for (let x = spacing / 2; x < canvas.width; x += spacing) {
        for (let y = spacing / 2; y < canvas.height; y += spacing) {
          const dx = x - state.centerX;
          const dy = y - state.centerY;
          const distance = Math.sqrt(dx * dx + dy * dy);

          const scaleJitter = 1 + Math.sin(time * 0.01 + x * y) * 0.15 * state.pulseIntensity;
          const normalizedDist = Math.min(distance / (maxRadius * 0.8), 1);
          const baseRadius = normalizedDist * (spacing * 0.28);
          const dotRadius = Math.max(0.1, baseRadius * scaleJitter);

          if (dotRadius > 0.5) {
            ctx.beginPath();
            ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Lightning bolts
      if (state.sparkDensity > 0 && Math.random() < 0.04 * state.sparkDensity) {
        const startAngle = Math.random() * Math.PI * 2;
        state.lightningBolts.push({
          angle: startAngle,
          segments: 4 + Math.floor(Math.random() * 5),
          width: 2 + Math.random() * 3,
          life: 1.0,
          seed: Math.random()
        });
      }

      ctx.strokeStyle = currentTheme.lightning;
      ctx.shadowColor = currentTheme.lightning;

      for (let b = state.lightningBolts.length - 1; b >= 0; b--) {
        const bolt = state.lightningBolts[b];
        ctx.lineWidth = bolt.width * bolt.life;
        ctx.shadowBlur = 15 * bolt.life;

        ctx.beginPath();
        let curX = state.centerX;
        let curY = state.centerY;
        ctx.moveTo(curX, curY);

        const baseDistance = maxRadius * 0.7;

        for (let s = 1; s <= bolt.segments; s++) {
          const progress = s / bolt.segments;
          const targetDist = progress * baseDistance;

          const angleJitter = (Math.random() - 0.5) * 0.45;
          const targetAngle = bolt.angle + angleJitter;

          const nextX = state.centerX + Math.cos(targetAngle) * targetDist;
          const nextY = state.centerY + Math.sin(targetAngle) * targetDist;

          ctx.lineTo(nextX, nextY);
        }
        ctx.stroke();

        bolt.life -= dt * 4.5;
        if (bolt.life <= 0) {
          state.lightningBolts.splice(b, 1);
        }
      }

      ctx.shadowBlur = 0;

      // Glow center orb
      const focalGrad = ctx.createRadialGradient(
        state.centerX, state.centerY, 0,
        state.centerX, state.centerY, 120 + Math.sin(time * 0.01) * 30
      );
      focalGrad.addColorStop(0, "#ffffff");
      focalGrad.addColorStop(0.3, currentTheme.bgInner);
      focalGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = focalGrad;
      ctx.beginPath();
      ctx.arc(state.centerX, state.centerY, 150, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      animFrameId = requestAnimationFrame(updateAndRender);
    };

    animFrameId = requestAnimationFrame(updateAndRender);

    // Initial load pop-burst
    setTimeout(() => {
      triggerInteractionExplosion(canvas.width / 2, canvas.height / 2, "Maths with Indika");
    }, 450);

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      container.removeEventListener("mousemove", onMouseMove);
      container.removeEventListener("touchmove", onTouchMove);
      container.removeEventListener("click", onClick);
      cancelAnimationFrame(animFrameId);
    };
  }, [phase]);

  // Handle typing event to release spark lightning
  const handleLoginInputReaction = () => {
    playRetroSound("type");
    const state = canvasStateRef.current;
    state.targetCenterX += (Math.random() - 0.5) * 24;
    state.targetCenterY += (Math.random() - 0.5) * 24;

    if (Math.random() < 0.22) {
      state.lightningBolts.push({
        angle: Math.random() * Math.PI * 2,
        segments: 3 + Math.floor(Math.random() * 3),
        width: 1.5 + Math.random() * 2,
        life: 0.6,
        seed: Math.random()
      });
    }
  };

  // Form Submission handles
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = canvasRef.current?.width || 500;
    const h = canvasRef.current?.height || 500;
    const normalizedEmail = email.trim().toLowerCase();

    setStatusAlert({ show: true, isSuccess: true, text: "AUTHENTICATING...", emoji: "⏳" });

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              whatsapp_number: whatsappNumber.trim(),
              exam_year: examYear,
            },
            emailRedirectTo: window.location.origin,
          },
        });

        if (error) throw error;

        // Supabase may create the account but withhold a session until
        // the user confirms their email. Do not route them into the portal.
        if (data.user && !data.session) {
          setStatusAlert({
            show: true,
            isSuccess: true,
            text: "ACCOUNT CREATED. PLEASE CHECK YOUR EMAIL AND VERIFY YOUR ADDRESS BEFORE LOGGING IN.",
            emoji: "📩",
          });
          setIsSignUp(false);
          return;
        }

        if (!data.user || !data.session) {
          throw new Error("Registration did not create an active session. Please try again or contact the site administrator.");
        }

        setCurrentUser(data.user);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (error) throw error;
        if (!data.user || !data.session) {
          throw new Error("Sign-in did not return an active session. Please try again.");
        }

        setCurrentUser(data.user);
      }

      const { data: { user: authenticatedUser }, error: sessionError } = await supabase.auth.getUser();
      if (sessionError) throw sessionError;
      if (!authenticatedUser) {
        throw new Error("Your session could not be verified. Please sign in again.");
      }

      setCurrentUser(authenticatedUser);
      setReactionImage("https://raw.githubusercontent.com/dulajbandara28-sketch/Rajans-Media-unit/main/correct%20password.png");
      setStatusAlert({
        show: true,
        isSuccess: true,
        text: "AUTHENTICATION SUCCESSFUL. CONNECTING YOUR ACCOUNT...",
        emoji: "⚡",
      });

      playRetroSound("login");

      if (triggerInteractionExplosionRef.current) {
        const expl = triggerInteractionExplosionRef.current;
        setTimeout(() => expl(w / 2, h / 2, "Maths with Indika"), 100);
        setTimeout(() => expl(w / 3, h / 2.5, "SUCCESS!"), 300);
        setTimeout(() => expl(w * 0.7, h * 0.6, "SOLVED!"), 500);
      }

      // Check admin access without blocking normal student sign-in if the
      // admins table has no matching row or is temporarily unavailable.
      setTimeout(async () => {
        setBlackoutActive(true);
        try {
          const { data: adminData } = await supabase
            .from("admins")
            .select("id")
            .eq("id", authenticatedUser.id)
            .maybeSingle();

          if (adminData) setIsAdmin(true);
          else setIsAdmin(false);

          setPhase(adminData ? "admin" : "selection");
        } catch (roleError) {
          console.error("Role lookup failed:", roleError);
          setIsAdmin(false);
          setPhase("selection");
        } finally {
          setBlackoutActive(false);
        }
      }, 1200);
    } catch (error: unknown) {
      const message = error instanceof Error
        ? error.message
        : "An unexpected authentication error occurred.";

      console.error("Authentication failed:", error);
      setReactionImage("https://raw.githubusercontent.com/dulajbandara28-sketch/Rajans-Media-unit/main/Wrong%20password.png");
      setStatusAlert({
        show: true,
        isSuccess: false,
        text: message.toUpperCase(),
        emoji: "⚠️",
      });

      playRetroSound("fail");

      if (canvasStateRef.current) {
        canvasStateRef.current.shaking = true;
        canvasStateRef.current.shakeTimer = 24;
      }

      if (triggerInteractionExplosionRef.current) {
        triggerInteractionExplosionRef.current(w / 2, h / 2, "TRY AGAIN!");
      }

      setTimeout(() => {
        setStatusAlert((prev) => (
          prev.isSuccess ? prev : { ...prev, show: false }
        ));
        setReactionImage("https://raw.githubusercontent.com/dulajbandara28-sketch/Rajans-Media-unit/main/Static.png");
      }, 6000);
    }
  };

  const triggerForgotClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!email) {
      setStatusAlert({
        show: true,
        isSuccess: false,
        text: "PLEASE ENTER YOUR EMAIL ADDRESS FIRST",
        emoji: "⚠️"
      });
      triggerToast("Email address required for password recovery");
      return;
    }

    const w = canvasRef.current?.width || 500;
    const h = canvasRef.current?.height || 500;
    if (triggerInteractionExplosionRef.current) {
      triggerInteractionExplosionRef.current(w / 2, h / 2, "RECOVERY!");
    }
    
    setStatusAlert({ show: true, isSuccess: true, text: "SENDING RECOVERY LINK...", emoji: "🔄" });
    triggerToast("Initiating password recovery protocol...");

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });

      if (error) throw error;

      setStatusAlert({ show: true, isSuccess: true, text: "RECOVERY LINK SENT TO EMAIL", emoji: "📩" });
      triggerToast("Check your email for the password recovery link");
    } catch (error: any) {
      setStatusAlert({ show: true, isSuccess: false, text: error.message || "FAILED TO SEND RECOVERY LINK", emoji: "❌" });
      triggerToast("Password recovery failed");
    }
  };

  // ---------------------------------------------------------------------------
  // Phase 3 (Dashboard) Event Handlers & Security Binds
  // ---------------------------------------------------------------------------
  // Auto-render KaTeX on dashboard transition
  useEffect(() => {
    if (phase !== "dashboard") return;

    setTimeout(() => {
      const renderMath = (window as any).renderMathInElement;
      if (renderMath) {
        renderMath(document.body, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\(", right: "\\)", display: false },
            { left: "\\[", right: "\\]", display: true }
          ],
          throwOnError: false
        });
      }
    }, 120);
  }, [phase]);

  // Video Events Sync Hooks
  useEffect(() => {
    if (phase !== "dashboard") return;
    const video = videoRef.current;
    if (!video) return;

    const onLoadedMetadata = () => {
      setVideoDuration(video.duration);
    };

    const onTimeUpdate = () => {
      if (!secureBlackout) {
        setVideoCurrentTime(video.currentTime);
      }
    };

    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("timeupdate", onTimeUpdate);

    return () => {
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("timeupdate", onTimeUpdate);
    };
  }, [phase, secureBlackout]);

  // Security Focus Listeners (Screenshot Safeguards)
  useEffect(() => {
    if (phase !== "dashboard") return;

    const triggerScreenshotBlock = () => {
      if (firstPlayHappened && !secureBlackout) {
        // Synchronously hide the video immediately before React state updates
        // This is crucial to beat the Windows Snipping Tool screen freeze
        const videoContainer = document.getElementById("video-container");
        if (videoContainer) videoContainer.style.visibility = "hidden";
        
        setSecureBlackout(true);
        videoRef.current?.pause();
        setVideoPlaying(false);
        triggerToast("Secure Shield Lock Activated");
      }
    };

    const handleWindowBlur = () => {
      triggerScreenshotBlock();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerScreenshotBlock();
      }
    };

    const handleHardwarePrintScreen = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen" || e.keyCode === 44) {
        // Clear clipboard
        try {
            navigator.clipboard.writeText("");
        } catch (err) {}
        triggerScreenshotBlock();
      }
    };

    const handleKeyDownSecurityBlock = (e: KeyboardEvent) => {
      // Windows Snipping Tool (Win + Shift + S)
      if (e.metaKey && e.shiftKey && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        triggerScreenshotBlock();
      }
      
      // Mac Screenshots (Cmd + Shift + 3, 4, 5)
      if (e.metaKey && e.shiftKey && ["3", "4", "5"].includes(e.key)) {
        e.preventDefault();
        triggerScreenshotBlock();
      }

      // Limit printing, console inspect window overlays, and saving
      if ((e.ctrlKey || e.metaKey) && (e.key === "p" || e.key === "P")) {
        e.preventDefault();
        triggerScreenshotBlock();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        triggerScreenshotBlock();
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "i" || e.key === "I")) {
        e.preventDefault();
        triggerScreenshotBlock();
      }
    };

    window.addEventListener("blur", handleWindowBlur);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("keyup", handleHardwarePrintScreen);
    window.addEventListener("keydown", handleKeyDownSecurityBlock);

    return () => {
      window.removeEventListener("blur", handleWindowBlur);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("keyup", handleHardwarePrintScreen);
      window.removeEventListener("keydown", handleKeyDownSecurityBlock);
    };
  }, [phase, secureBlackout, firstPlayHappened]);

  // Dashboard Video Controller Methods
  const togglePlay = () => {
    if (secureBlackout) {
      // Restore video visibility
      const videoContainer = document.getElementById("video-container");
      if (videoContainer) videoContainer.style.visibility = "visible";
      
      setSecureBlackout(false);
      triggerToast("System Decrypted & Unlocked");
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    if (video.paused || video.ended) {
      video
        .play()
        .then(() => {
          setVideoPlaying(true);
          setFirstPlayHappened(true);
        })
        .catch((err) => {
          console.error("Playback restriction: " + err.message);
        });
    } else {
      video.pause();
      setVideoPlaying(false);
    }
  };

  const skipTime = (amount: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + amount));
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    if (videoMuted) {
      video.muted = false;
      setVideoMuted(false);
      video.volume = videoVolume;
    } else {
      video.muted = true;
      setVideoMuted(true);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVideoVolume(val);
    const video = videoRef.current;
    if (video) {
      video.volume = val;
      if (val === 0) {
        video.muted = true;
        setVideoMuted(true);
      } else {
        video.muted = false;
        setVideoMuted(false);
      }
    }
  };

  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVideoCurrentTime(val);
    const video = videoRef.current;
    if (video) {
      video.currentTime = val;
    }
  };

  const handleSpeedChange = (rate: string) => {
    const r = parseFloat(rate);
    setPlaybackSpeed(r);
    const video = videoRef.current;
    if (video) {
      video.playbackRate = r;
      triggerToast(`Speed Rate: ${rate}x`);
    }
  };

  const triggerPiP = () => {
    const video = videoRef.current;
    if (!video) return;

    try {
      if (document.pictureInPictureElement) {
        document.exitPictureInPicture();
      } else {
        video.requestPictureInPicture();
      }
    } catch (e) {
      triggerToast("PiP requires browser support.");
    }
  };

  const toggleFullscreen = () => {
    const wrapper = videoWrapperRef.current;
    if (!wrapper) return;

    try {
      if (!document.fullscreenElement) {
        wrapper.requestFullscreen().catch((err) => {
          console.error("Fullscreen blocked: " + err.message);
        });
        // Start auto-hide timer when entering fullscreen
        resetControlsTimer();
      } else {
        document.exitFullscreen();
        setControlsVisible(true);
        if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
      }
    } catch (e) {
      triggerToast("Fullscreen requires user event permissions.");
    }
  };

  const resetControlsTimer = () => {
    setControlsVisible(true);
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = setTimeout(() => {
      if (document.fullscreenElement) {
        setControlsVisible(false);
      }
    }, 15000);
  };

  const handleVideoAreaMouseMove = () => {
    if (document.fullscreenElement) {
      resetControlsTimer();
    }
  };

  const handlePaperRedirect = () => {
    triggerToast("Redirecting to Model Paper Drive...");
    setTimeout(() => {
      window.open("https://drive.google.com/file/d/1vF65nDJfpxT4bvIw1-Vr7MXo5YmlHSgf/view?usp=drivesdk", "_blank");
    }, 400);
  };

  // Helper formatting seconds into clean MM:SS format
  const formatTime = (secs: number) => {
    if (isNaN(secs)) return "0:00";
    const mins = Math.floor(secs / 60);
    const remainder = Math.floor(secs % 60);
    return `${mins}:${remainder < 10 ? "0" : ""}${remainder}`;
  };

  // 3D Parallax Mouse Handlers
  const handleParallaxMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const rotY = (x / rect.width - 0.5) * 10;
    const rotX = (y / rect.height - 0.5) * -10;

    card.style.transform = `perspective(1200px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(12px)`;
    card.style.background = `
      radial-gradient(circle at ${x}px ${y}px, rgba(255, 140, 0, 0.12), transparent 40%),
      linear-gradient(135deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.02))
    `;
  };

  const handleParallaxLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    card.style.transform = "perspective(1200px) rotateX(0deg) rotateY(0deg)";
    card.style.background = "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))";
  };

  return (
    <div className="w-screen min-h-screen relative overflow-x-hidden md:cursor-none select-none">
      
      {/* High-Grade Intellectual Property Security Shield */}
      <SecurityPlus />
      
      {/* Custom Interactive Cursor Dot & Ring (Desktop only) */}
      <div 
        id="interactive-cursor"
        className="hidden md:block pointer-events-none fixed z-[99999] -translate-x-1/2 -translate-y-1/2 select-none"
        style={{
          left: `${cursorPos.x}px`,
          top: `${cursorPos.y}px`,
        }}
      >
        <div className={`rounded-full border border-orange-400 bg-orange-500/10 absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ${
          isHoveringClickable ? "w-10 h-10 border-orange-300 bg-orange-500/20 scale-125" : "w-6 h-6"
        }`} />
        <div className={`w-1.5 h-1.5 rounded-full bg-orange-400 absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-150 ${
          isHoveringClickable ? "bg-orange-300 scale-150" : ""
        }`} />
      </div>

      {/* Cinematic theatrical blackout shader overlay */}
      <div 
        id="blackout-screen" 
        className={`cinematic-blackout ${blackoutActive ? "blackout-active" : ""}`}
      />

      {/* =======================================================================
          PHASE 1: THE ACADEMIC LOADING SCREEN
          ======================================================================= */}
      {phase === "loading" && (
        <div className="phase-loading-theme relative min-h-screen w-screen flex flex-col justify-between overflow-hidden bg-[#FBFAF8] text-[#1a1a1a]">
          
          <div className="premium-radial-bg" />

          <div className="relative z-20 flex flex-col justify-between h-screen w-full py-8 md:py-12 px-6">
            
            {/* Header Titles with realistic typewriter staggered enters */}
            <div className="text-center w-full max-w-5xl mx-auto select-none mt-8 md:mt-12 flex flex-col items-center">
              <h2 id="title-line-1" className="classy-serif-text text-2xl sm:text-3xl md:text-4xl italic font-normal mb-3 text-orange-500 flex flex-wrap justify-center gap-x-2">
                {"Maths with".split(" ").map((word, wIdx) => (
                  <span key={wIdx} className="inline-block whitespace-nowrap">
                    {word.split("").map((char, i) => (
                      <span
                        key={i}
                        className="typewriter-char select-none"
                        style={{ animationDelay: `${(wIdx * 6 + i) * 0.05}s` }}
                        dangerouslySetInnerHTML={{ __html: char }}
                      />
                    ))}
                  </span>
                ))}
              </h2>
              <h1 id="title-line-2" className="classy-serif-text text-3xl sm:text-6xl md:text-8xl lg:text-9xl font-semibold tracking-tighter text-[#1a1a1a] leading-none mb-1 flex flex-wrap justify-center gap-x-3">
                {"INDIKA RATHNINDA".split(" ").map((word, wIdx) => (
                  <span key={wIdx} className="inline-block whitespace-nowrap">
                    {word.split("").map((char, i) => (
                      <span
                        key={i}
                        className="typewriter-char select-none"
                        style={{ animationDelay: `${0.4 + (wIdx * 8 + i) * 0.05}s` }}
                        dangerouslySetInnerHTML={{ __html: char }}
                      />
                    ))}
                  </span>
                ))}
              </h1>
              <p className="text-[10px] uppercase tracking-[0.4em] text-orange-400 font-bold mt-6 select-none animate-pulse">
                Initializing Educational Environment
              </p>
            </div>

            {/* Teacher Presentation Image - elegant editorial cutout style with sunset glow back aura */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-5xl flex justify-center items-end h-[55vh] sm:h-[60vh] md:h-[65vh] pointer-events-none z-10 overflow-visible">
              <div className="absolute bottom-10 w-80 h-80 sm:w-[500px] sm:h-[500px] bg-orange-400 rounded-full filter blur-[100px] opacity-25 z-0" />
              <img
                id="teacher-cutout"
                src="https://raw.githubusercontent.com/dulajbandara28-sketch/Rajans-Media-unit/main/bg%20remvoed.png"
                alt="Indika Rathninda Portrait"
                className="h-full w-auto object-contain select-none transform translate-y-3 scale-110 opacity-100 z-10 transition-all duration-300 pointer-events-none"
                onError={handleTeacherImageFallback}
              />
            </div>

            {/* Portal Progress Loader */}
            <div className="w-full max-w-md mx-auto flex flex-col items-center mt-auto z-30 pb-8 text-[#1a1a1a]">
              <div className="loader-box-border w-full bg-white/90 backdrop-blur border border-orange-200/50 px-6 py-5 shadow-lg rounded-xl">
                <div className="w-full flex justify-between items-center mb-3 px-1 text-[10px] font-bold uppercase tracking-widest text-[#1a1a1a]">
                  <span id="loader-status" className="font-sans text-orange-600">{loaderStatus}</span>
                  <span id="loader-percentage" className="font-mono text-orange-500">{percentage}%</span>
                </div>
                <div className="w-full h-1.5 bg-orange-100/40 relative overflow-hidden rounded-full">
                  <div
                    id="loader-bar"
                    className="loader-accent-bar absolute inset-y-0 left-0 bg-[#1a1a1a] transition-all duration-100 ease-linear rounded-full"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Est 2024 copy note from design */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[9px] uppercase tracking-[0.3em] text-[#999] select-none text-center font-semibold">
              Combine Maths
            </div>

          </div>
        </div>
      )}

      {/* =======================================================================
          PHASE 2: POP-ART COMIC LOGIN CANVAS
          ======================================================================= */}
      {phase === "login" && (
        <div className="phase-login-theme grid grid-cols-1 lg:grid-cols-2 h-screen w-screen overflow-hidden">
          
          {/* Left Panel: Comic Access UI */}
          <div className="comic-left-container h-full flex flex-col justify-between p-6 sm:p-10 md:p-12 z-30 relative overflow-y-auto">
            
            {/* Halftone backdrop array */}
            <div className="comic-halftone-backdrop absolute inset-0 pointer-events-none" />

            {/* Header Badge */}
            <div className="relative z-10 select-none">
              <div className="flex items-center space-x-2">
                <div 
                  className="comic-header-badge px-4 py-2 text-lg md:text-xl tracking-wider uppercase select-none"
                  style={{ fontFamily: "'Luckiest Guy', cursive" }}
                >
                  Indika.Rathninda
                </div>
              </div>
            </div>

            {/* Visual Debug Box */}
            <div className="mb-4 bg-black text-green-400 p-4 font-mono text-xs z-50 relative border-2 border-green-500 rounded whitespace-pre-wrap max-w-sm mx-auto shadow-lg shadow-green-500/20">
              <span className="text-white font-bold mb-1 block uppercase">System Trace:</span>
              {debugInfo}
            </div>

            {/* Central Form Container */}
            <div className="w-full max-w-sm mx-auto flex flex-col relative z-20 py-6">
              <h1 className="text-3xl sm:text-4xl font-black text-black leading-tight mb-2 tracking-tight uppercase">
                {isSignUp ? "Join the Portal" : "Welcome Hero"}
              </h1>
              <p className="text-xs text-gray-700 mb-6 font-semibold uppercase tracking-wider">
                {isSignUp ? "Sign up to access Maths with Indika" : "Log in to sync with the Maths.IndikaRathninda"}
              </p>

              {/* Secure dynamic interactive status alert box */}
              {statusAlert.show && (
                <div 
                  id="statusAlert" 
                  className={`mb-6 p-4 font-bold text-xs flex items-center space-x-2 animate-bounce ${
                    statusAlert.isSuccess ? "comic-status-alert-success" : "comic-status-alert-error"
                  }`}
                >
                  <span className="text-lg">{statusAlert.emoji}</span>
                  <span className="uppercase tracking-wider leading-tight text-xs font-black">{statusAlert.text}</span>
                </div>
              )}

              <form id="loginForm" onSubmit={handleLoginSubmit} className="space-y-5">
                
                {isSignUp && (
                  <div>
                    <label className="block text-xs font-black text-black uppercase tracking-wider mb-2">
                      FULL NAME
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      onInput={handleLoginInputReaction}
                      placeholder="Indika Rathninda"
                      className="comic-input-bold w-full"
                    />
                  </div>
                )}

                {isSignUp && (
                  <div>
                    <label className="block text-xs font-black text-black uppercase tracking-wider mb-2 mt-4">
                      WHATSAPP NUMBER
                    </label>
                    <input
                      type="tel"
                      required
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      onInput={handleLoginInputReaction}
                      placeholder="+94 7X XXX XXXX"
                      className="comic-input-bold w-full"
                    />
                  </div>
                )}

                {isSignUp && (
                  <div>
                    <label className="block text-xs font-black text-black uppercase tracking-wider mb-2 mt-4">A/L EXAMINATION YEAR</label>
                    <select value={examYear} onChange={(e) => setExamYear(e.target.value as "2027" | "2028")} className="comic-input-bold w-full" required>
                      <option value="2027">2027 A/L</option>
                      <option value="2028">2028 A/L</option>
                    </select>
                  </div>
                )}

                {/* Email address field */}
                <div>
                  <label className="block text-xs font-black text-black uppercase tracking-wider mb-2">
                    EMAIL ADDRESS
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onInput={handleLoginInputReaction}
                    placeholder="indika@rathninda.com"
                    className="comic-input-bold w-full"
                  />
                </div>

                {/* Password / key field */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-black text-black uppercase tracking-wider">
                      SECURE KEY
                    </label>
                    {!isSignUp && (
                      <a 
                        href="#" 
                        onClick={triggerForgotClick} 
                        className="text-xs font-black text-red-600 tracking-wider hover:underline font-bold"
                      >
                        FORGOT?
                      </a>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onInput={handleLoginInputReaction}
                      placeholder="••••••••••••"
                      className="comic-input-bold w-full pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black transition-colors"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                {/* Action primary enter button */}
                <div className="pt-3">
                  <HapticAppleButton 
                    type="submit" 
                    tooltipTitle="SECURE BINDING ENTER"
                    tooltipDesc="Validates G.C.E. A/L specialist credentials and establishes session tunneling."
                    className="comic-btn-bold w-full py-4 text-center cursor-pointer uppercase tracking-wider font-extrabold block"
                  >
                    {isSignUp ? "SIGN UP" : "ENTER"}
                  </HapticAppleButton>
                </div>
                
                <div className="text-center mt-4">
                  <button
                    type="button"
                    onClick={() => setIsSignUp(!isSignUp)}
                    className="text-xs font-bold text-black hover:underline uppercase tracking-wider"
                  >
                    {isSignUp ? "Already have an account? Log In" : "Need an account? Sign Up"}
                  </button>
                </div>

              </form>
            </div>

            {/* Footer balanced spacer */}
            <div className="text-[10px] font-bold text-black uppercase tracking-widest z-10 w-full text-left">
              G.C.E. A/L Combined Mathematics
            </div>

          </div>

          {/* Right Panel: Interactive Comic Speed-Ray Canvas */}
          <div 
            ref={animationContainerRef} 
            id="animationContainer" 
            className="col-span-1 lg:col-span-1 h-full relative overflow-hidden bg-[#0b0b0f] cursor-crosshair"
          >
            {/* Speed-Ray Canvas draws vivid mathematical rays */}
            <canvas ref={canvasRef} id="burstCanvas" className="absolute inset-0 w-full h-full block z-10" />

            {/* Character reaction portrait artwork positioned beautifully as original */}
            <img
              id="reactionImage"
              src={reactionImage}
              alt="Reaction Status Illustration"
              className="absolute bottom-0 left-0 w-full object-contain pointer-events-none select-none transition-all duration-300 z-15"
              style={{ zIndex: 15, maxHeight: "65%" }}
              onError={handleTeacherImageFallback}
            />

            {/* UI floating text particles layer */}
            <div ref={uiOverlayRef} id="uiOverlay" className="absolute inset-0 pointer-events-none z-20 overflow-hidden" />

          </div>

        </div>
      )}

       {phase === "selection" && currentUser && (
        <StudentFinderOS
          courses={revisionVideos}
          currentUser={currentUser}
          isAdmin={isAdmin}
          onOpenAdmin={() => setPhase("admin")}
          onLogout={handleLogout}
        />
      )}

div>
      )}

      {phase === "lab" && (
        <AnimatedSubsLabs 
          onBack={() => {
            playRetroSound("pop");
            setPhase("dashboard");
          }} 
          playAudio={playRetroSound} 
        />
      )}

      {/* Floating alert toast notifications - styled to glass aesthetic */}
      <div 
        id="toast" 
        className={`fixed bottom-6 right-6 bg-black/80 backdrop-blur-md border border-orange-500/30 py-3.5 px-5 flex items-center gap-3.5 z-50 rounded-xl shadow-xl transition-all duration-500 ease-out ${
          toast.show ? "translate-y-0 opacity-100" : "translate-y-24 opacity-0 pointer-events-none"
        }`}
      >
        <span className="text-orange-400 font-bold text-xs">🛡️</span>
        <span id="toast-msg" className="text-xs uppercase tracking-[0.12em] font-extrabold text-white">
          {toast.msg}
        </span>
      </div>

      {/* =======================================================================
          PHASE UPDATE PASSWORD
          ======================================================================= */}
      {phase === "updatePassword" && (
        <div className="phase-login-theme flex items-center justify-center h-screen w-screen overflow-hidden bg-[#0b0b0f] p-6">
          <div className="w-full max-w-sm mx-auto p-8 bg-white rounded-xl shadow-2xl relative z-20">
            <h1 className="text-3xl font-black text-black leading-tight mb-2 tracking-tight uppercase">
              Update Password
            </h1>
            <p className="text-xs text-gray-700 mb-6 font-semibold uppercase tracking-wider">
              Enter your new secure key
            </p>
            <form onSubmit={handleUpdatePassword} className="space-y-5">
              <div>
                <label className="text-xs font-black text-black uppercase tracking-wider mb-2 block">
                  NEW SECURE KEY
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="comic-input-bold w-full pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
              <div className="pt-3">
                <HapticAppleButton 
                  type="submit" 
                  tooltipTitle="UPDATE KEY"
                  tooltipDesc="Updates your credentials in the secure vault."
                  className="comic-btn-bold w-full py-4 text-center cursor-pointer uppercase tracking-wider font-extrabold block"
                >
                  SAVE NEW PASSWORD
                </HapticAppleButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =======================================================================
          PHASE X: ADMIN PANEL
          ======================================================================= */}
      {phase === "admin" && (
        <AdminControlPanel onViewStudentSite={() => setPhase("selection")} onLogout={handleLogout} />
      )}

    </div>
  );
}
