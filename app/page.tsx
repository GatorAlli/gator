"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { publicAssetPath } from "@/lib/utils";
import ContactForm from "./components/ContactForm";
import {
  Archivo_Black,
  Caveat,
  IBM_Plex_Mono,
  Manrope,
} from "next/font/google";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* Fonts */
const archivo = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--gator-archivo",
});
const cursive = Caveat({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--gator-cursive",
});
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--gator-mono",
});
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--gator-manrope",
});

/* Rotating G: real GLB model, touch dragging and its own canvas */
function RotatingG() {
  const mount = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    const abort = new AbortController();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !matchMedia("(pointer:coarse)").matches,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }
    /* Neutral tone mapping keeps the logo's saturated greens from washing out */
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "3D GATOR logo sculpture. Drag or use arrow keys to explore.",
    );
    host.appendChild(canvas);
    const scene = new THREE.Scene(),
      pivot = new THREE.Group(),
      model = new THREE.Group(),
      modelSize = new THREE.Vector3();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
    camera.position.z = 5.6;
    scene.add(pivot, new THREE.HemisphereLight(0xffffff, 0x143419, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(-3, 4, 5);
    scene.add(key);
    const edge = new THREE.DirectionalLight(0xffffff, 0.5);
    edge.position.set(4, 0.5, 2);
    scene.add(edge);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture;
    /* Low env intensity so the letters keep the nav logo's greens instead of washing out */
    scene.environmentIntensity = 0.15;
    room.dispose();
    pmrem.dispose();
    let alive = true,
      visible = true,
      frame = 0,
      last = 0,
      clock = 0;
    let targetX = 0,
      targetY = 0,
      currentX = 0,
      currentY = 0;
    let drag: {
      id: number;
      x: number;
      y: number;
      rx: number;
      ry: number;
    } | null = null;
    const dispose = (object: THREE.Object3D) =>
      object.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        node.geometry.dispose();
        for (const mat of Array.isArray(node.material)
          ? node.material
          : [node.material])
          mat.dispose();
      });
    function fit() {
      const w = Math.max(1, host!.clientWidth),
        h = Math.max(1, host!.clientHeight);
      renderer.setPixelRatio(
        Math.min(
          devicePixelRatio || 1,
          matchMedia("(pointer:coarse)").matches ? 1 : 1.5,
        ),
      );
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = 5.6;
      camera.updateProjectionMatrix();
      /* Scale the word to fill ~88% of the visible width or ~70% of the height */
      if (modelSize.x > 0) {
        const viewH =
          2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 5.6;
        model.scale.setScalar(
          Math.min(
            (viewH * camera.aspect * 0.88) / modelSize.x,
            (viewH * 0.7) / modelSize.y,
          ),
        );
      }
      schedule();
    }
    function schedule() {
      if (alive && visible && !document.hidden && !frame)
        frame = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      frame = 0;
      if (!alive || !visible || document.hidden) return;
      if (!drag && !motion.matches && now - last < 30) {
        schedule();
        return;
      }
      const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
      last = now;
      if (!motion.matches) clock += dt;
      const ease = motion.matches ? 1 : 1 - Math.exp(-dt / 0.09);
      currentX += (targetX - currentX) * ease;
      currentY += (targetY - currentY) * ease;
      /* Gentle sway keeps the word readable instead of spinning it backwards */
      pivot.rotation.set(
        0.12 + currentX,
        -0.25 + currentY + Math.sin(clock * 0.45) * 0.4,
        -0.05,
      );
      pivot.position.y = motion.matches ? 0 : Math.sin(clock * 0.55) * 0.04;
      renderer.render(scene, camera);
      if (
        !motion.matches ||
        Math.abs(targetX - currentX) + Math.abs(targetY - currentY) > 0.001
      )
        schedule();
    }
    new GLTFLoader().load(
      publicAssetPath("/gator-3d.glb"),
      (gltf) => {
        if (!alive) {
          dispose(gltf.scene);
          return;
        }
        /* The GLB ships a 200x200 floor plane; drop it so only the letters render */
        const floor = gltf.scene.getObjectByName("Graphite_floor");
        if (floor) {
          floor.removeFromParent();
          dispose(floor);
        }
        /* Center the letters on the pivot and remember their size for fit() */
        const box = new THREE.Box3().setFromObject(gltf.scene);
        box.getSize(modelSize);
        gltf.scene.position.sub(box.getCenter(new THREE.Vector3()));
        model.add(gltf.scene);
        pivot.add(model);
        setReady(true);
        fit();
      },
      undefined,
      () => {
        if (alive) setReady(false);
      },
    );
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (
          e.isPrimary === false ||
          (e.pointerType === "mouse" && e.button !== 0)
        )
          return;
        drag = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          rx: targetX,
          ry: targetY,
        };
        canvas.setPointerCapture?.(e.pointerId);
        schedule();
      },
      { signal: abort.signal },
    );
    canvas.addEventListener(
      "pointermove",
      (e) => {
        if (!drag || drag.id !== e.pointerId) return;
        targetX = drag.rx + (e.clientY - drag.y) * 0.012;
        targetY = drag.ry + (e.clientX - drag.x) * 0.012;
        schedule();
      },
      { signal: abort.signal },
    );
    const reset = () => {
      drag = null;
      targetX = targetY = 0;
      schedule();
    };
    for (const event of [
      "pointerup",
      "pointercancel",
      "lostpointercapture",
    ] as const)
      canvas.addEventListener(event, reset, { signal: abort.signal });
    canvas.addEventListener(
      "keydown",
      (e) => {
        if (
          !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(
            e.key,
          )
        )
          return;
        e.preventDefault();
        if (e.key === "Home") reset();
        if (e.key === "ArrowLeft") targetY -= 0.25;
        if (e.key === "ArrowRight") targetY += 0.25;
        if (e.key === "ArrowUp") targetX -= 0.25;
        if (e.key === "ArrowDown") targetX += 0.25;
        schedule();
      },
      { signal: abort.signal },
    );
    canvas.addEventListener("keyup", reset, { signal: abort.signal });
    canvas.addEventListener(
      "webglcontextlost",
      (e) => {
        e.preventDefault();
        setReady(false);
        alive = false;
        cancelAnimationFrame(frame);
      },
      { signal: abort.signal },
    );
    document.addEventListener(
      "visibilitychange",
      () => {
        last = 0;
        if (document.hidden) {
          cancelAnimationFrame(frame);
          frame = 0;
        } else schedule();
      },
      { signal: abort.signal },
    );
    window.addEventListener("blur", reset, { signal: abort.signal });
    motion.addEventListener("change", schedule, { signal: abort.signal });
    const observer = new ResizeObserver(fit);
    observer.observe(host);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = 0;
      if (visible) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    visibility.observe(host);
    fit();
    return () => {
      alive = false;
      abort.abort();
      observer.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      dispose(pivot);
      environment.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);
  return (
    <div
      ref={mount}
      className={`sculpture-stage ${ready ? "is-rendered" : ""}`}
    >
      {/* Rotating G fallback */}
      <div className="sculpture-fallback" aria-hidden="true">
        <img
          src={publicAssetPath("/gator-logo.png")}
          width="480"
          height="153"
          alt=""
        />
      </div>
    </div>
  );
}

/* Rotating projects: native carousel, swipe, keyboard and project links.
   "poster" cards show Instagram artwork; "site" cards show a live website. */
type Project = {
  title: string;
  category: string;
  description: string;
  kind: "poster" | "site";
  href: string;
  /* Shown in the window bar of site cards. */
  domain?: string;
  image: string;
  width: number;
  height: number;
  color: string;
  ink: string;
};
const projects: Project[] = [
  {
    title: "Clean",
    category: "LAUNDRY BOOKING",
    description:
      "Find, compare, order and track local laundry services in Dhaka.",
    kind: "poster",
    href: "https://www.instagram.com/gator.gd/p/DeEAQ1BjzAy/",
    image: publicAssetPath("/project-clean.jpg"),
    width: 1122,
    height: 1402,
    color: "#b9d66d",
    ink: "#101810",
  },
  {
    title: "bilai.",
    category: "CAT ADOPTION",
    description: "Connecting pet parents and adopters in Bangladesh.",
    kind: "site",
    href: "https://bilaibd.com",
    domain: "bilaibd.com",
    image: publicAssetPath("/projects/bilai.webp"),
    width: 1600,
    height: 828,
    color: "#fa7d1f",
    ink: "#101810",
  },
  {
    title: "Giftour",
    category: "INCLUSIVE TRAVEL",
    description: "A travel-planning app for neurodivergent travellers.",
    kind: "poster",
    href: "https://www.instagram.com/gator.gd/p/DdZJfl3j2Y1/",
    image: publicAssetPath("/project-giftour.jpg"),
    width: 1080,
    height: 1350,
    color: "#b5c6df",
    ink: "#101810",
  },
  {
    title: "Ariq Arko",
    category: "PERSONAL PORTFOLIO",
    description: "A portfolio for a Dhaka filmmaker and student leader.",
    kind: "site",
    href: "https://ariq-arko-portfolio.vercel.app",
    domain: "ariq-arko-portfolio.vercel.app",
    image: publicAssetPath("/projects/ariq-arko.webp"),
    width: 1600,
    height: 829,
    color: "#aa0dff",
    ink: "#fbf6ff",
  },
  {
    title: "Felix Controls",
    category: "BUILDING AUTOMATION",
    description: "Building automation and energy controls engineering.",
    kind: "site",
    href: "https://felixbd.com",
    domain: "felixbd.com",
    image: publicAssetPath("/projects/felix.webp"),
    width: 1600,
    height: 733,
    color: "#155430",
    ink: "#f6f5ed",
  },
];
/* Signed distance from the front card: 0 is front, ±1 the side cards,
   ±2 tucked behind them. Works for any number of projects. */
const offsetOf = (index: number, selected: number) => {
  const count = projects.length;
  const half = Math.floor(count / 2);
  return ((index - selected + count + half) % count) - half;
};
function RotatingProjects() {
  /* "previous" lets a card that wraps from one end to the other skip its
     transition instead of sliding across the whole stack. */
  const [view, setView] = useState({ selected: 0, previous: 0 });
  const selected = view.selected;
  const setSelected = (index: number) =>
    setView((value) => ({ selected: index, previous: value.selected }));
  const [interacting, setInteracting] = useState(false);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    dragging: boolean;
  } | null>(null);
  const suppressClick = useRef(0);
  const select = (step: number) =>
    setView((value) => ({
      selected: (value.selected + step + projects.length) % projects.length,
      previous: value.selected,
    }));
  /* Auto-rotate even while the mouse rests over the cards. */
  useEffect(() => {
    if (interacting) return;
    const motion = matchMedia("(prefers-reduced-motion:reduce)");
    const timer = setInterval(() => {
      if (!document.hidden && !motion.matches) select(1);
    }, 4000);
    return () => clearInterval(timer);
  }, [interacting, selected]);
  const release = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== event.pointerId) return;
    if (drag.current.dragging) suppressClick.current = performance.now() + 500;
    drag.current = null;
    setInteracting(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };
  return (
    <div
      className="rotating-projects"
      role="region"
      aria-roledescription="carousel"
      aria-label="Selected projects"
    >
      <div
        className="window-stack"
        tabIndex={0}
        aria-label="Drag left or right to browse projects. Click a side card to select it. Click the front card to open its project."
        style={{ touchAction: "pan-y" }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            select(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
        onPointerDown={(event) => {
          if (
            event.isPrimary === false ||
            (event.pointerType === "mouse" && event.button !== 0)
          )
            return;
          drag.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            dragging: false,
          };
          setInteracting(true);
        }}
        onPointerMove={(event) => {
          const gesture = drag.current;
          if (!gesture || gesture.id !== event.pointerId) return;
          const dx = event.clientX - gesture.x,
            dy = event.clientY - gesture.y;
          if (
            !gesture.dragging &&
            Math.abs(dx) > 8 &&
            Math.abs(dx) > Math.abs(dy)
          ) {
            gesture.dragging = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            suppressClick.current = performance.now() + 500;
          }
          if (!gesture.dragging) return;
          event.preventDefault();
          if (Math.abs(dx) > 60) {
            select(dx < 0 ? 1 : -1);
            gesture.x = event.clientX;
          }
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onPointerLeave={() => {
          if (drag.current && !drag.current.dragging) {
            drag.current = null;
            setInteracting(false);
          }
        }}
        onClickCapture={(event) => {
          if (performance.now() < suppressClick.current) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        {projects.map((item, index) => {
          const offset = offsetOf(index, selected);
          const wrapped = Math.abs(offset - offsetOf(index, view.previous)) > 1;
          const hidden = Math.abs(offset) > 1;
          const art = (
            <img
              src={item.image}
              alt={
                offset === 0
                  ? `${item.title} ${item.kind === "site" ? "website" : "project artwork"}`
                  : ""
              }
              width={item.width}
              height={item.height}
              decoding="async"
              draggable={false}
            />
          );
          return (
            <article
              key={item.title}
              className={`project-window project-window--${item.kind}`}
              data-wrapping={wrapped || undefined}
              data-offset={Math.max(-3, Math.min(3, offset))}
              inert={hidden}
              aria-hidden={hidden || undefined}
              style={
                {
                  "--card": item.color,
                  "--ink": item.ink,
                } as React.CSSProperties
              }
            >
              <div className="window-bar mono">
                <span
                  className="slide-count"
                  role="img"
                  aria-label={`Project ${index + 1} of ${projects.length}`}
                >
                  <b>{String(index + 1).padStart(2, "0")}</b>
                  <span className="slide-pips" aria-hidden="true">
                    {projects.map((pip, pipIndex) => (
                      <i
                        key={pip.title}
                        className={pipIndex === index ? "is-current" : ""}
                      />
                    ))}
                  </span>
                </span>
                {item.domain ? (
                  <span className="window-domain">{item.domain}</span>
                ) : null}
                <span className="window-controls" aria-hidden="true">
                  − □ ×
                </span>
              </div>
              {offset === 0 ? (
                <a
                  className="window-art"
                  href={item.href}
                  aria-label={
                    item.kind === "site"
                      ? `Visit ${item.title} at ${item.domain}`
                      : `View ${item.title} on Instagram`
                  }
                  draggable={false}
                >
                  {art}
                </a>
              ) : (
                <button
                  type="button"
                  className="window-art project-pick"
                  tabIndex={-1}
                  onClick={() => setSelected(index)}
                  aria-label={`Bring ${item.title} to the front`}
                >
                  {art}
                </button>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* Back to top: reference double-chevron, turned upward */
function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => setVisible(window.scrollY > 450);
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => window.removeEventListener("scroll", update);
  }, []);
  if (!visible) return null;
  return (
    <button
      className="back-to-top"
      type="button"
      aria-label="Back to top"
      onClick={() => {
        window.scrollTo({
          top: 0,
          behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
            ? "instant"
            : "smooth",
        });
      }}
    >
      <svg
        viewBox="0 0 32 32"
        width="25"
        height="25"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M13 5 3 16l10 11M29 5 19 16l10 11" />
      </svg>
    </button>
  );
}

/* Studio text reveal */
function WordReveal() {
  const ref = useRef<HTMLParagraphElement>(null);
  const [progress, setProgress] = useState(1);
  const text =
    "We’re Gator. We build web apps around real needs: an easier laundry day, a home for a cat, a trip that feels right.";
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion:reduce)");
    let frame = 0;
    const draw = () => {
      frame = 0;
      if (motion.matches) {
        setProgress(1);
        return;
      }
      const top = ref.current?.getBoundingClientRect().top ?? 0;
      setProgress(
        Math.max(
          0,
          Math.min(1, (innerHeight * 0.92 - top) / (innerHeight * 0.55)),
        ),
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    draw();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, []);
  const words = text.split(" ");
  return (
    <p ref={ref} className="word-reveal" aria-label={text}>
      {words.map((word, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={index / words.length > progress ? "is-muted" : ""}
        >
          {word}
          {index < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}

/* Contact: tiny black specks falling at random, drifting on a shared wind */
type Speck = {
  x: number;
  y: number;
  r: number;
  vy: number;
  amp: number;
  freq: number;
  phase: number;
  alpha: number;
  twinkle: number;
};
function FallingDots() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0;
    let h = 0;
    let specks: Speck[] = [];
    let raf = 0;
    let last = 0;
    let t = 0;
    const rand = (min: number, max: number) =>
      min + Math.random() * (max - min);
    const spawn = (scatter: boolean): Speck => {
      const depth = Math.random();
      const r = 0.35 + Math.pow(depth, 3) * 1.9;
      return {
        x: rand(0, w),
        y: scatter ? rand(0, h) : -r - rand(0, 80),
        r,
        vy: (10 + Math.pow(Math.random(), 1.6) * 95) * (0.55 + r * 0.35),
        amp: rand(1, 20),
        freq: rand(0.25, 1.7),
        phase: rand(0, Math.PI * 2),
        alpha: rand(0.25, 0.9),
        twinkle: rand(0.4, 2.4),
      };
    };
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(170, Math.round((w * h) / 4200));
      specks = Array.from({ length: count }, () => spawn(true));
      draw();
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const wind = Math.sin(t * 0.21) * 9 + Math.sin(t * 0.57 + 1.3) * 5;
      for (const d of specks) {
        const x =
          d.x + Math.sin(t * d.freq + d.phase) * d.amp + wind * (d.y / h);
        const a = d.alpha * (0.78 + 0.22 * Math.sin(t * d.twinkle + d.phase));
        ctx.globalAlpha = a;
        ctx.fillStyle = "#050805";
        ctx.beginPath();
        ctx.arc(x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      specks.forEach((d, i) => {
        d.y += d.vy * dt;
        if (d.y - d.r > h) specks[i] = spawn(false);
      });
      draw();
      raf = requestAnimationFrame(tick);
    };
    const run = () => {
      if (raf || still.matches) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const resize = new ResizeObserver(fit);
    resize.observe(host);
    const seen = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? run() : stop()),
      { rootMargin: "200px" },
    );
    seen.observe(host);
    const motion = () => (still.matches ? (stop(), draw()) : run());
    still.addEventListener("change", motion);
    return () => {
      stop();
      resize.disconnect();
      seen.disconnect();
      still.removeEventListener("change", motion);
    };
  }, []);
  return <canvas ref={ref} className="falling-dots" aria-hidden="true" />;
}

/* Homepage */
export default function Home() {
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    const compact = matchMedia("(max-width:760px)");
    const change = () => {
      if (!compact.matches) setMenu(false);
    };
    window.addEventListener("keydown", close);
    compact.addEventListener("change", change);
    return () => {
      window.removeEventListener("keydown", close);
      compact.removeEventListener("change", change);
    };
  }, []);
  return (
    <div
      className={`gator-home ${archivo.variable} ${cursive.variable} ${mono.variable} ${manrope.variable}`}
    >
      {/* Navbar */}
      <header className="site-header">
        <Link className="header-logo" href="/" aria-label="Gator home">
          <img
            src={publicAssetPath("/gator-logo.png")}
            width="480"
            height="153"
            alt="Gator"
          />
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/work">Work</Link>
          <Link href="#about">Studio</Link>
          <Link href="#contact">Contact</Link>
        </nav>
        <button
          className="menu-button"
          aria-label={menu ? "Close menu" : "Open menu"}
          aria-controls="home-mobile-nav"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          <span />
          <span />
        </button>
        {menu && (
          <nav
            id="home-mobile-nav"
            className="home-mobile-nav"
            aria-label="Mobile navigation"
          >
            <Link href="/work" onClick={() => setMenu(false)}>
              Work
            </Link>
            <Link href="#about" onClick={() => setMenu(false)}>
              Studio
            </Link>
            <Link href="#contact" onClick={() => setMenu(false)}>
              Contact
            </Link>
          </nav>
        )}
      </header>
      {/* Homepage */}
      <main id="main">
        <section className="hero" id="top" aria-labelledby="hero-title">
          <div className="hero-top mono">
            <span className="hero-label">Independent web studio</span>
            <span className="hero-place">Dhaka, Bangladesh</span>
          </div>
          <div className="hero-composition">
            <h1 id="hero-title">
              <span>Websites that don’t suck.</span>
              <span className="hero-cursive">Designed with character.</span>
              <span>Built around people.</span>
            </h1>
            <RotatingG />
          </div>
          <div className="hero-bottom">
            <Link className="primary-link" href="/work">
              Explore our work
            </Link>
          </div>
        </section>
        <section
          className="selected section-pad"
          id="selected"
          aria-labelledby="work-title"
        >
          <div className="section-head">
            <h2 className="section-title" id="work-title">
              Selected work
            </h2>
          </div>
          <RotatingProjects />
        </section>
        <section
          className="about section-pad"
          id="about"
          aria-labelledby="about-title"
        >
          <div className="section-head">
            <h2 className="section-title" id="about-title">
              The studio
            </h2>
          </div>
          <div className="about-grid">
            <p className="about-lead">
              Small team.
              <br />
              Sharp focus.
            </p>
            <div className="recognition">
              <Link
                className="seal"
                href="https://www.instagram.com/gator.gd/p/DdgzUE5j68j/"
                aria-label="Excellence in Social Impact, AnimalHack 2026, for Bilai"
              >
                <svg viewBox="0 0 200 200" aria-hidden="true">
                  <circle className="seal-fill" cx="100" cy="100" r="98" />
                  <circle className="seal-edge" cx="100" cy="100" r="98" />
                  <path
                    id="ring-a"
                    d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0"
                    fill="none"
                  />
                  <g className="seal-ring">
                    <text textLength="486" lengthAdjust="spacing">
                      <textPath
                        href="#ring-a"
                        textLength="486"
                        lengthAdjust="spacing"
                      >
                        EXCELLENCE IN SOCIAL IMPACT ✦ ANIMALHACK 2026 ✦
                      </textPath>
                    </text>
                  </g>
                  <text
                    className="seal-name"
                    x="100"
                    y="108"
                    textAnchor="middle"
                  >
                    BILAI.
                  </text>
                </svg>
              </Link>
              <Link
                className="seal seal-reverse"
                href="https://www.instagram.com/gator.gd/p/DdZJfl3j2Y1/"
                aria-label="Top 15 finalist, AI Ideathon 2026, for Giftour"
              >
                <svg viewBox="0 0 200 200" aria-hidden="true">
                  <circle className="seal-fill" cx="100" cy="100" r="98" />
                  <circle className="seal-edge" cx="100" cy="100" r="98" />
                  <path
                    id="ring-b"
                    d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0"
                    fill="none"
                  />
                  <g className="seal-ring">
                    <text textLength="486" lengthAdjust="spacing">
                      <textPath
                        href="#ring-b"
                        textLength="486"
                        lengthAdjust="spacing"
                      >
                        TOP 15 FINALIST ✦ AI IDEATHON 2026 ✦
                      </textPath>
                    </text>
                  </g>
                  <text
                    className="seal-name"
                    x="100"
                    y="108"
                    textAnchor="middle"
                  >
                    GIFTOUR
                  </text>
                </svg>
              </Link>
            </div>
            <div className="about-copy">
              <WordReveal />
              <p>
                We care about the whole experience, from the first impression to
                the detail that makes someone’s day easier.
              </p>
            </div>
          </div>
        </section>
        <section
          className="contact section-pad"
          id="contact"
          aria-labelledby="contact-title"
        >
          <FallingDots />
          <h2 id="contact-title">
            <span>Make your</span>
            <span>next move.</span>
          </h2>
          <ContactForm />
        </section>
      </main>
      <footer className="site-footer">
        <div className="footer-contact">
          <div className="contact-channels">
            <Link
              className="contact-channel"
              href="mailto:hello@gator.studio"
              aria-label="Email Gator at hello@gator.studio"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="14" rx="2"></rect>
                <path d="m3 6 9 7 9-7"></path>
              </svg>
              <span>
                Email<small>hello@gator.studio</small>
              </span>
            </Link>
            <Link
              className="contact-channel"
              href="https://www.instagram.com/gator.gd/"
              aria-label="Visit Gator on Instagram"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="5"></rect>
                <circle cx="12" cy="12" r="4"></circle>
                <circle
                  cx="17.5"
                  cy="6.5"
                  r=".8"
                  fill="currentColor"
                  stroke="none"
                ></circle>
              </svg>
              <span>
                Instagram<small>@gator.gd</small>
              </span>
            </Link>
          </div>
        </div>
      </footer>
      {/* arrow */}
      <BackToTop />
      <style jsx global>{`
        .gator-home {
          --bg: #050805;
          --text: #f6f5ed;
          --muted: #adb8a4;
          --primary: #68cc35;
          --line: #374532;
          --font-display: var(--gator-archivo), Arial, sans-serif;
          --font-sans: var(--gator-manrope), Arial, sans-serif;
          --font-mono: var(--gator-mono), monospace;
          --gutter: clamp(20px, 4vw, 76px);
        }
        @supports (color: oklch(75% 0.25 139)) {
          .gator-home {
            --primary: oklch(75% 0.25 139);
          }
        }
        .gator-home * {
          box-sizing: border-box;
        }
        .gator-home {
          scroll-behavior: smooth;
          scroll-padding-top: 92px;
        }
        .gator-home {
          margin: 0;
          background: var(--bg);
          color: var(--text);
          font-family: var(--font-sans);
          -webkit-font-smoothing: antialiased;
        }
        .gator-home a {
          color: inherit;
          text-decoration: none;
        }
        .gator-home button {
          font: inherit;
          color: inherit;
          cursor: pointer;
        }
        .gator-home img {
          display: block;
          max-width: 100%;
          height: auto;
        }
        .gator-home button,
        .gator-home a {
          -webkit-tap-highlight-color: transparent;
        }
        .gator-home a:focus-visible,
        .gator-home button:focus-visible,
        .gator-home canvas:focus-visible {
          outline: 2px solid var(--primary);
          outline-offset: 6px;
        }
        .gator-home [hidden] {
          display: none !important;
        }
        .gator-home h1,
        .gator-home h2,
        .gator-home h3,
        .gator-home p {
          margin: 0;
        }
        .gator-home .mono {
          font: 400 12px/1.6 var(--font-mono);
          letter-spacing: 0.06em;
        }
        .gator-home .skip-link {
          position: fixed;
          top: -90px;
          left: 16px;
          background: var(--primary);
          color: var(--bg);
          padding: 16px;
          z-index: 100;
        }
        .gator-home .skip-link:focus {
          top: 12px;
        }
        .gator-home .site-header {
          height: 88px;
          position: sticky;
          top: 0;
          z-index: 30;
          padding: 0 var(--gutter);
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #050805f5;
          backdrop-filter: blur(14px);
        }
        .gator-home .header-logo {
          display: block;
          width: 128px;
          flex-shrink: 0;
        }
        .gator-home .desktop-nav {
          display: flex;
          gap: 40px;
          align-items: center;
          font: 500 12px/1 var(--font-mono);
          text-transform: uppercase;
        }
        .gator-home .desktop-nav a {
          padding: 15px 0;
          position: relative;
        }
        .gator-home .desktop-nav a::after {
          content: "";
          position: absolute;
          bottom: 6px;
          left: 0;
          width: 100%;
          height: 1px;
          background: var(--primary);
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.25s;
        }
        .gator-home .desktop-nav a:hover::after {
          transform: scaleX(1);
        }
        .gator-home .desktop-nav span {
          margin-left: 10px;
          color: var(--primary);
        }
        .gator-home .menu-button {
          display: none;
        }
        .gator-home .home-mobile-nav {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: var(--bg);
          padding: 20px;
          border-bottom: 1px solid var(--line);
        }
        .gator-home .home-mobile-nav a {
          display: block;
          padding: 16px 0;
          font-size: 24px;
        }
        .gator-home .hero {
          padding: 24px var(--gutter) 28px;
          display: flex;
          flex-direction: column;
          overflow: clip;
        }
        .gator-home .hero-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          padding-bottom: 16px;
          font-size: 11px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--muted);
        }
        .gator-home .hero-label,
        .gator-home .hero-place {
          display: inline-flex;
          align-items: center;
          gap: 12px;
        }
        .gator-home .hero-composition {
          position: relative;
          display: grid;
          grid-template-columns: 1.06fr 1fr;
          align-items: center;
          flex: 1;
          min-height: 320px;
          max-width: 1600px;
          width: 100%;
          margin: 8px auto 0;
        }
        .gator-home .hero h1 {
          font: 400 clamp(36px, 4.3vw, 72px)/1 var(--font-display);
          letter-spacing: -0.045em;
          text-wrap: balance;
          z-index: 2;
          pointer-events: none;
          align-self: end;
        }
        .gator-home .hero h1 > .hero-cursive {
          font-family: var(--gator-cursive), cursive;
          font-weight: 600;
          font-size: 1.25em;
          letter-spacing: 0;
          line-height: 0.9;
        }
        .gator-home .hero h1 > span {
          display: block;
          padding-bottom: 0.065em;
        }
        .gator-home .sculpture-stage {
          position: relative;
          min-width: 0;
          height: 100%;
          min-height: 320px;
          isolation: isolate;
        }
        .gator-home .sculpture-stage canvas {
          width: 100%;
          height: 100%;
          position: absolute;
          inset: 0;
          display: block;
          opacity: 0;
          transition: opacity 0.4s;
          touch-action: pan-y;
          cursor: grab;
          outline-offset: -10px;
        }
        .gator-home .sculpture-stage canvas:active {
          cursor: grabbing;
        }
        .gator-home .sculpture-fallback {
          position: absolute;
          inset: 0;
        }
        .gator-home .sculpture-fallback img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }
        .gator-home .sculpture-stage.is-rendered canvas {
          opacity: 1;
        }
        .gator-home .sculpture-stage.is-rendered .sculpture-fallback {
          visibility: hidden;
        }
        .gator-home .hero-bottom {
          position: relative;
          display: flex;
          align-items: center;
          gap: 40px;
          margin-top: 8px;
          padding-top: 12px;
        }
        .gator-home .hero-bottom .primary-link {
          margin-left: auto;
        }
        /* Orbiting border: a conic gradient spins around the 1px border box. */
        @property --border-angle {
          syntax: "<angle>";
          inherits: false;
          initial-value: 0deg;
        }
        @keyframes orbit-border {
          to {
            --border-angle: 360deg;
          }
        }
        .gator-home .primary-link {
          --border-angle: 0deg;
          --fill: var(--primary);
          --orbit: conic-gradient(
            from var(--border-angle),
            #1d5a00 0deg,
            #3bbc00 100deg,
            #cdfba9 142deg,
            #f4ffe8 166deg,
            #8cf04f 185deg,
            #2a8200 230deg,
            #1d5a00 360deg
          );
          position: relative;
          isolation: isolate;
          display: inline-flex;
          align-items: center;
          justify-content: space-between;
          gap: 36px;
          border: 1px solid transparent;
          background:
            linear-gradient(var(--fill), var(--fill)) padding-box,
            var(--orbit) border-box;
          color: var(--bg);
          padding: 17px 25px;
          min-height: 56px;
          font-size: 14px;
          font-weight: 700;
          animation: orbit-border 7s linear infinite;
        }
        .gator-home .primary-link::before {
          content: "";
          position: absolute;
          inset: -2px;
          z-index: -1;
          background: var(--orbit);
          filter: blur(4px);
          opacity: 0.15;
          pointer-events: none;
          transition: opacity 0.3s;
        }
        @media (hover: hover) {
          .gator-home .primary-link:hover {
            --fill: color-mix(in oklab, var(--primary) 82%, white);
          }
          .gator-home .primary-link:hover::before {
            opacity: 0.35;
          }
        }
        .gator-home .primary-link:focus-visible::before {
          opacity: 0.35;
        }
        .gator-home .primary-link:active {
          --fill: color-mix(in oklab, var(--primary) 85%, black);
        }
        @media (prefers-reduced-motion: reduce) {
          .gator-home .primary-link {
            --border-angle: 150deg;
          }
        }
        .gator-home .motion-toggle {
          display: flex;
          gap: 12px;
          align-items: center;
          background: none;
          border: 0;
          min-height: 44px;
          padding: 12px 0;
          font: 400 10px var(--font-mono);
          color: var(--muted);
        }
        .gator-home .motion-toggle span {
          font-size: 14px;
        }
        .gator-home .section-pad {
          padding: 36px var(--gutter) 90px;
        }
        .gator-home .section-head {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          text-align: left;
          margin-bottom: 44px;
        }
        .gator-home .section-title {
          position: relative;
          color: var(--text);
          font: 400 clamp(52px, 9vw, 148px) / 0.9 var(--font-display);
          letter-spacing: -0.045em;
          text-wrap: balance;
        }
        .gator-home .selected {
          background: #080d08;
          overflow: clip;
        }
        .gator-home .about {
          background: #0e150d;
          padding-top: 44px;
        }
        .gator-home .about-grid {
          display: grid;
          grid-template-columns: auto auto minmax(0, 610px);
          justify-content: space-between;
          align-items: center;
          gap: clamp(24px, 4vw, 64px);
          padding: 0;
        }
        .gator-home .about-lead {
          font: 400 clamp(38px, 5.5vw, 86px)/1.02 var(--font-display);
          letter-spacing: -0.04em;
          text-wrap: balance;
        }
        .gator-home .about-copy {
          max-width: 610px;
        }
        .gator-home .about-copy p {
          font-size: clamp(20px, 2.3vw, 32px);
          line-height: 1.4;
          letter-spacing: -0.02em;
          text-wrap: pretty;
        }
        .gator-home .about-copy p + p {
          margin-top: 28px;
          font-size: 16px;
          line-height: 1.65;
          color: var(--muted);
          letter-spacing: 0;
        }
        .gator-home .word-reveal span {
          transition: color 0.25s;
          color: var(--text);
        }
        .gator-home .word-reveal span.is-muted {
          color: #7e8e77;
        }
        .gator-home .recognition {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: clamp(12px, 1.4vw, 20px);
        }
        .gator-home .seal {
          display: block;
          width: clamp(120px, 11vw, 160px);
          aspect-ratio: 1;
          color: var(--text);
        }
        .gator-home .seal svg {
          display: block;
          width: 100%;
          height: 100%;
          overflow: visible;
        }
        .gator-home .seal-fill {
          fill: var(--primary);
          transform-origin: 100px 100px;
          transform: scale(0);
          transition: transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1);
        }
        .gator-home .seal-edge {
          fill: none;
          stroke: var(--line);
          stroke-width: 1;
          transition: stroke 0.3s;
        }
        .gator-home .seal-ring {
          transform-origin: 100px 100px;
          animation: seal-spin 32s linear infinite paused;
        }
        .gator-home .seal:hover .seal-ring,
        .gator-home .seal:focus-visible .seal-ring {
          animation-play-state: running;
        }
        .gator-home .seal-reverse .seal-ring {
          animation-direction: reverse;
        }
        .gator-home .seal-ring text {
          fill: var(--muted);
          font: 500 12.5px var(--font-mono);
          transition: fill 0.3s;
        }
        .gator-home .seal-name {
          fill: var(--text);
          font: 400 22px var(--font-display);
          letter-spacing: -0.02em;
          transition: fill 0.3s;
        }
        .gator-home .seal:hover .seal-fill,
        .gator-home .seal:focus-visible .seal-fill {
          transform: scale(1);
        }
        .gator-home .seal:hover .seal-ring text,
        .gator-home .seal:hover .seal-name,
        .gator-home .seal:focus-visible .seal-ring text,
        .gator-home .seal:focus-visible .seal-name {
          fill: var(--bg);
        }
        @keyframes seal-spin {
          to {
            transform: rotate(360deg);
          }
        }
        .gator-home .contact {
          background: var(--primary);
          color: var(--bg);
          padding-top: 96px;
          padding-bottom: 96px;
          position: relative;
          overflow: hidden;
        }
        .gator-home .falling-dots {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
        }
        .gator-home .contact h2 {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          font: 400 clamp(64px, 12vw, 200px)/0.88 var(--font-display);
          letter-spacing: -0.05em;
          margin: 0 0 64px;
          text-align: left;
        }
        .gator-home .contact-link {
          display: flex;
          align-items: center;
          gap: 30px;
          font-size: clamp(19px, 2.7vw, 38px);
          font-weight: 600;
          border-bottom: 2px solid currentColor;
          padding-bottom: 22px;
          min-height: 56px;
        }
        .gator-home .contact-handle {
          margin-left: auto;
          font: 500 13px var(--font-mono);
        }
        .gator-home .contact-link > span:last-child {
          font-size: 42px;
          transition: translate 0.25s;
        }
        .gator-home .contact-link:hover > span:last-child {
          translate: 5px -5px;
        }
        .gator-home .contact :focus-visible {
          outline-color: var(--bg);
        }
        @media (min-width: 1800px) {
          .gator-home .hero-composition {
            min-height: 400px;
          }
        }
        @media (max-width: 1000px) {
          .gator-home .hero-composition {
            min-height: 300px;
          }
          .gator-home .hero h1 {
            font-size: 4.4vw;
          }
          .gator-home .sculpture-stage {
            min-height: 280px;
          }
          .gator-home .hero-bottom {
            gap: 22px;
          }
          .gator-home .primary-link {
            gap: 22px;
            padding: 16px;
          }
          .gator-home .about-grid {
            gap: 5vw;
          }
        }
        @media (max-width: 760px) {
          .gator-home {
            scroll-padding-top: 70px;
          }
          .gator-home .site-header {
            height: 70px;
          }
          .gator-home .header-logo {
            width: 108px;
          }
          .gator-home .desktop-nav {
            display: none;
          }
          .gator-home .menu-button {
            display: grid;
            gap: 7px;
            place-content: center;
            background: none;
            border: 0;
            width: 44px;
            height: 44px;
          }
          .gator-home .menu-button span {
            width: 22px;
            height: 1px;
            background: var(--text);
          }
          .gator-home .hero {
            padding-top: 22px;
          }
          .gator-home .hero-top {
            font-size: 10px;
            padding-bottom: 12px;
          }
          .gator-home .hero-composition {
            grid-template-columns: 1fr;
            min-height: 0;
            padding-top: 20px;
          }
          .gator-home .hero h1 {
            font-size: clamp(30px, 7.6vw, 56px);
            line-height: 1;
            position: relative;
          }
          .gator-home .sculpture-stage {
            height: 340px;
            min-height: 0;
            margin-top: -10px;
          }
          .gator-home .hero-bottom {
            flex-wrap: wrap;
            gap: 20px;
            padding-top: 20px;
          }
          .gator-home .hero-bottom .primary-link {
            margin-left: 0;
          }
          .gator-home .primary-link {
            flex: 1;
            max-width: 300px;
          }
          .gator-home .motion-toggle {
            margin-left: auto;
          }
          .gator-home .section-pad {
            padding-bottom: 65px;
          }
          .gator-home .about-grid {
            grid-template-columns: 1fr;
            gap: 35px;
            padding: 55px 0 0;
          }
          .gator-home .recognition {
            flex-direction: row;
            justify-content: center;
            gap: 20px;
          }
          .gator-home .seal {
            width: min(40vw, 170px);
          }
          .gator-home .about-lead {
            font-size: 52px;
          }
          .gator-home .about-copy p {
            font-size: 25px;
          }
          .gator-home .contact h2 {
            margin: 56px 0;
            font-size: clamp(44px, 10.5vw, 78px);
          }
          .gator-home .contact-link {
            font-size: 19px;
            flex-wrap: wrap;
            gap: 12px;
          }
          .gator-home .contact-handle {
            margin-left: 0;
            order: 2;
            flex-basis: 100%;
            font-size: 12px;
          }
          .gator-home .contact-link > span:last-child {
            margin-left: auto;
            font-size: 30px;
          }
        }
        @media (max-width: 380px) {
          .gator-home .hero-top {
            font-size: 10px;
          }
          .gator-home .sculpture-stage {
            height: 285px;
          }
          .gator-home .hero h1 {
            font-size: 7.4vw;
          }
          .gator-home .motion-toggle {
            font-size: 9px;
          }
          .gator-home .primary-link {
            font-size: 12px;
            gap: 16px;
          }
        }
        .gator-home.motion-paused *,
        .gator-home.motion-paused *::before,
        .gator-home.motion-paused *::after {
          animation-play-state: paused !important;
        }
        .gator-home.motion-paused .word-reveal span {
          color: var(--text);
        }
        @media (prefers-reduced-motion: reduce) {
          .gator-home {
            scroll-behavior: auto;
          }
          .gator-home *,
          .gator-home *::before,
          .gator-home *::after {
            animation: none !important;
            transition: none !important;
          }
          .gator-home .word-reveal span.is-muted {
            color: var(--text);
          }
        }
        /* The work display follows the supplied walkthrough: full panels that stack on scroll. */
        .gator-home .project-stack {
          padding-top: 42px;
        }
        .gator-home .project-panel {
          position: sticky;
          top: 108px;
          display: grid;
          grid-template-columns: 42% 58%;
          height: 76svh;
          min-height: 540px;
          max-height: 760px;
          margin-bottom: 32px;
          border: 1px solid #39522f;
          background: #0d1b0b;
          transform-origin: center top;
          overflow: hidden;
          will-change: transform;
        }
        .gator-home .project-panel:last-child {
          margin-bottom: 0;
        }
        .gator-home .bilai-panel {
          background: #10220d;
        }
        .gator-home .giftour-panel {
          background: #142810;
        }
        .gator-home .project-copy {
          padding: 40px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 35px;
        }
        .gator-home .project-copy > .mono {
          color: var(--muted);
          font-size: 12px;
        }
        .gator-home .project-copy h3 {
          font: 400 clamp(48px, 5.5vw, 90px)/1 var(--font-display);
          letter-spacing: -0.04em;
          text-wrap: balance;
          margin-bottom: 26px;
        }
        .gator-home .project-copy p {
          font-size: clamp(17px, 1.8vw, 26px);
          line-height: 1.4;
          max-width: 370px;
          letter-spacing: -0.02em;
          text-wrap: pretty;
          color: #c5d0bd;
        }
        .gator-home .project-open {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 15px 0;
          border-bottom: 1px solid #809b73;
          font-size: 13px;
          max-width: 270px;
        }
        .gator-home .project-open span {
          font-size: 26px;
          color: var(--primary);
          transition: translate 0.25s;
        }
        .gator-home .project-open:hover span {
          translate: 4px -4px;
        }
        .gator-home .project-art {
          display: grid;
          place-items: center;
          padding: 35px;
          min-width: 0;
          overflow: hidden;
          background: radial-gradient(
            ellipse at 50% 50%,
            #74ab3533,
            transparent 73%
          );
        }
        .gator-home .project-art img {
          width: 100%;
          height: 100%;
          max-height: calc(76svh - 70px);
          object-fit: contain;
          filter: drop-shadow(0 25px 28px #0006);
          transition: transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);
        }
        .gator-home .project-art:hover img {
          transform: scale(1.025);
        }
        @media (min-width: 1800px) {
          .gator-home .project-art img {
            max-height: 690px;
          }
        }
        @media (max-width: 1000px) {
          .gator-home .project-copy {
            padding: 28px;
          }
          .gator-home .project-art {
            padding: 24px;
          }
        }
        @media (max-width: 760px) {
          .gator-home .project-stack {
            padding-top: 28px;
          }
          .gator-home .project-panel {
            position: relative;
            top: auto;
            display: flex;
            flex-direction: column;
            height: auto;
            min-height: 0;
            max-height: none;
            margin-bottom: 24px;
            will-change: auto;
          }
          .gator-home .project-copy {
            padding: 25px;
            gap: 28px;
          }
          .gator-home .project-copy h3 {
            font-size: 48px;
            margin-bottom: 16px;
          }
          .gator-home .project-copy p {
            font-size: 18px;
            max-width: 420px;
          }
          .gator-home .project-open {
            max-width: none;
          }
          .gator-home .project-art {
            padding: 0 25px 28px;
          }
          .gator-home .project-art img {
            height: auto;
            max-height: 480px;
            max-width: 100%;
            width: auto;
          }
          .gator-home .project-art:hover img {
            transform: none;
          }
        }
        .gator-home.motion-paused .project-panel {
          transform: none !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .gator-home .project-panel {
            position: relative;
            top: auto;
            transform: none !important;
            will-change: auto;
          }
        }
        /* Color-matched project surfaces; original artwork remains unfiltered. */
        .gator-home .project-panel {
          --panel-ink: #101810;
          --panel-muted: #25331d;
          background: #b9d66d;
          color: var(--panel-ink);
          border-color: #10181035;
          margin-bottom: 0;
        }
        .gator-home .bilai-panel {
          --panel-muted: #362013;
          background: #fa7d1f;
        }
        .gator-home .giftour-panel {
          --panel-muted: #263044;
          background: #b5c6df;
        }
        .gator-home .project-copy > .mono,
        .gator-home .project-copy p {
          color: var(--panel-muted);
        }
        .gator-home .project-copy h3 {
          font-family: var(--font-sans);
          font-weight: 700;
          letter-spacing: -0.07em;
        }
        .gator-home .project-open {
          border-color: #10181088;
        }
        .gator-home .project-open span {
          color: var(--panel-ink);
        }
        .gator-home .project-art {
          background: none;
          padding: 46px;
        }
        .gator-home .project-art img {
          max-height: calc(76svh - 100px);
          transform: rotate(-4deg);
          filter: drop-shadow(0 25px 24px #10181035);
        }
        .gator-home .bilai-panel .project-art img {
          transform: rotate(4deg);
        }
        .gator-home .giftour-panel .project-art img {
          transform: rotate(-3deg);
        }
        .gator-home .project-art:hover img {
          transform: rotate(0) scale(1.015);
        }
        .gator-home .project-panel a:focus-visible {
          outline-color: var(--panel-ink);
        }
        @media (min-width: 1800px) {
          .gator-home .project-art img {
            max-height: 650px;
          }
        }
        @media (max-width: 760px) {
          .gator-home .project-panel {
            margin-bottom: 22px;
          }
          .gator-home .project-art {
            padding: 10px 35px 35px;
          }
          .gator-home .project-art img {
            max-height: 460px;
            max-width: 90%;
          }
          .gator-home .project-art:hover img {
            transform: rotate(0);
          }
          .gator-home .project-copy h3 {
            font-size: 50px;
          }
        }
        /* Original artwork, animated only while its link is hovered or focused. */
        .gator-home .site-footer {
          background: var(--bg);
          color: var(--text);
          padding: 56px var(--gutter);
        }
        .gator-home .contact-channels {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 56px;
        }
        .gator-home .contact-channel {
          display: flex;
          align-items: center;
          gap: 14px;
          min-height: 56px;
          padding: 12px 0;
          transition: transform 0.25s;
        }
        .gator-home .contact-channel > svg {
          width: 26px;
          height: 26px;
          flex-shrink: 0;
        }
        .gator-home .contact-channel > span:not(.channel-arrow) {
          font: 600 14px/1.4 var(--font-sans);
        }
        .gator-home .contact-channel small {
          display: block;
          color: var(--muted);
          margin-top: 5px;
          font: 400 12px/1.5 var(--font-mono);
        }
        .gator-home .contact-channel .channel-arrow {
          font-size: 22px;
          margin-left: 10px;
          transition: transform 0.25s;
        }
        .gator-home .contact-channel:hover .channel-arrow {
          transform: translate(3px, -3px);
        }
        .gator-home .contact-channel:hover > span:not(.channel-arrow) {
          text-decoration: underline;
          text-underline-offset: 4px;
        }
        @media (max-width: 1050px) {
          .gator-home .contact-channels {
            gap: 40px;
          }
        }
        /* Phones: Email on the left edge, Instagram on the right edge. */
        @media (max-width: 760px) {
          .gator-home .contact-channels {
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 8px 24px;
          }
        }
        @media (max-width: 520px) {
          .gator-home .contact {
            padding-top: 64px;
            padding-bottom: 64px;
          }
          .gator-home .contact h2 {
            margin-bottom: 40px;
          }
          .gator-home .contact-channel {
            gap: 10px;
          }
          .gator-home .site-footer {
            padding-top: 40px;
            padding-bottom: 40px;
          }
          .gator-home .contact-channel > svg {
            width: 24px;
            height: 24px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .gator-home .header-logo img,
          .gator-home .contact-channel,
          .gator-home .contact-channel .channel-arrow,
          .gator-home .seal-fill {
            transition: none;
          }
          .gator-home .seal-ring {
            animation: none;
          }
          .gator-home .header-logo:hover img,
          .gator-home .header-logo:focus-visible img,
          .gator-home .work-page .header-logo:hover img,
          .gator-home .work-page .header-logo:focus-visible img {
            animation: none;
            transform: none;
            filter: drop-shadow(0 0 7px #74da4644);
          }
        }
        .gator-home.motion-paused .header-logo img {
          animation: none;
          transition: none;
          transform: none;
        }
        .gator-home .site-header {
          background: #000;
          backdrop-filter: none;
        }
        /* Original artwork, animated only while its link is hovered or focused. */
        .gator-home .header-logo img {
          transform-origin: 50% 55%;
          transition:
            transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1),
            filter 0.3s;
        }
        .gator-home .header-logo:hover img,
        .gator-home .header-logo:focus-visible img,
        .gator-home .work-page .header-logo:hover img,
        .gator-home .work-page .header-logo:focus-visible img {
          animation: logo-boil 0.5s steps(1, end) infinite;
          filter: drop-shadow(0 0 10px #74da4655);
        }
        .gator-home .header-logo:active img,
        .gator-home .work-page .header-logo:active img {
          animation: none;
          transform: scale(0.94);
        }
        /* Hand-drawn "boil": the logo redraws itself in tiny jittering frames. */
        @keyframes logo-boil {
          0% {
            transform: rotate(-1.2deg) scale(1.04);
          }
          33% {
            transform: rotate(1deg) scale(1.055);
          }
          66% {
            transform: rotate(-0.5deg) scale(1.035);
          }
        }
        /* Rotating projects. Cards are placed by data-offset: 0 is the front
                   card, ±1 the side cards, ±2 wait behind them, anything else hides. */
        .gator-home .window-stack {
          --art-h: clamp(250px, 30vw, 380px);
          --card-top: 105px;
          position: relative;
          perspective: 1400px;
          height: calc(var(--art-h) + 168px);
          max-width: 1240px;
          margin: 42px auto 0;
          overflow: hidden;
          cursor: grab;
          user-select: none;
        }
        .gator-home .window-stack:active {
          cursor: grabbing;
        }
        .gator-home .project-window {
          position: absolute;
          top: var(--card-top);
          left: 50%;
          width: 48%;
          max-width: 520px;
          border: 1px solid #374532;
          border-radius: 7px;
          overflow: hidden;
          background: var(--card);
          color: var(--ink);
          box-shadow: 0 35px 65px #0006;
          opacity: 0;
          transform: translateX(-50%) scale(0.5);
          transition:
            transform 0.8s cubic-bezier(0.2, 0.7, 0.2, 1),
            opacity 0.8s,
            filter 0.8s;
          transform-origin: center;
        }
        .gator-home .project-window[data-offset="0"] {
          z-index: 3;
          transform: translateX(-50%);
          opacity: 1;
        }
        .gator-home .project-window[data-offset="-1"] {
          z-index: 2;
          transform: translateX(-122%) translateY(-85px) rotateY(20deg)
            rotate(-5deg) scale(0.78);
          opacity: 1;
          filter: brightness(0.62);
        }
        .gator-home .project-window[data-offset="1"] {
          z-index: 2;
          transform: translateX(22%) translateY(-85px) rotateY(-20deg)
            rotate(5deg) scale(0.78);
          opacity: 1;
          filter: brightness(0.62);
        }
        .gator-home .project-window[data-offset="-2"] {
          z-index: 1;
          transform: translateX(-150%) translateY(-120px) rotateY(28deg)
            rotate(-9deg) scale(0.62);
          opacity: 1;
          filter: brightness(0.32);
        }
        .gator-home .project-window[data-offset="2"] {
          z-index: 1;
          transform: translateX(50%) translateY(-120px) rotateY(-28deg)
            rotate(9deg) scale(0.62);
          opacity: 1;
          filter: brightness(0.32);
        }
        /* A card jumping from one end of the stack to the other moves instantly. */
        .gator-home .project-window[data-wrapping] {
          transition: none;
        }
        .gator-home .window-bar {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          border-bottom: 1px solid
            color-mix(in srgb, var(--ink) 33%, transparent);
          font-size: 10px;
        }
        .gator-home .slide-count {
          display: inline-flex;
          flex: none;
          align-items: center;
          gap: 10px;
        }
        .gator-home .slide-count b {
          font-size: 1.6em;
          font-weight: 700;
          letter-spacing: -0.02em;
          line-height: 1;
        }
        .gator-home .slide-pips {
          display: inline-flex;
          gap: 4px;
        }
        .gator-home .slide-pips i {
          width: 14px;
          height: 3px;
          background: color-mix(in srgb, var(--ink) 20%, transparent);
        }
        .gator-home .slide-pips i.is-current {
          background: var(--ink);
        }
        .gator-home .window-domain {
          flex: 1;
          min-width: 0;
          overflow: hidden;
          text-align: center;
          text-overflow: ellipsis;
          white-space: nowrap;
          letter-spacing: 0.04em;
          opacity: 0.8;
        }
        .gator-home .window-controls {
          flex: none;
          margin-left: auto;
        }
        /* Artwork sits on the card colour: posters keep side margins, site
                   screenshots keep top and bottom margins, and nothing is cropped. */
        .gator-home .window-art {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: var(--art-h);
          padding: 16px;
          border: 0;
          background: none;
        }
        .gator-home .window-art img {
          width: auto;
          height: auto;
          max-width: 100%;
          max-height: 100%;
          user-select: none;
        }
        .gator-home .project-window--site .window-art img {
          border-radius: 4px;
          box-shadow:
            0 14px 30px #0005,
            0 0 0 1px color-mix(in srgb, var(--ink) 18%, transparent);
        }
        .gator-home .project-pick {
          cursor: pointer;
        }
        @media (max-width: 760px) {
          .gator-home .window-stack {
            /* Shorter cards on phones so wide site screenshots fill them. */
            --art-h: 190px;
            --card-top: 85px;
            height: calc(var(--card-top) + var(--art-h) + 40px);
            margin: 24px auto 6px;
          }
          .gator-home .project-window {
            width: 82%;
          }
          .gator-home .window-art {
            padding: 10px;
          }
          .gator-home .window-bar {
            gap: 8px;
            height: 34px;
            padding: 0 10px;
            font-size: 8px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .gator-home .project-window {
            transition: none;
          }
        }
        .gator-home .selected.section-pad {
          padding-bottom: 44px;
        }
        .gator-home .back-to-top {
          position: fixed;
          right: clamp(18px, 3vw, 40px);
          bottom: calc(22px + env(safe-area-inset-bottom));
          z-index: 60;
          display: grid;
          place-items: center;
          width: 52px;
          height: 52px;
          padding: 0;
          border: 1px solid #374532;
          border-radius: 50%;
          background: #050805;
          color: #f6f5ed;
          cursor: pointer;
          box-shadow: 0 8px 22px #0005;
          transition:
            color 0.2s,
            border-color 0.2s,
            transform 0.2s;
        }
        .gator-home .back-to-top svg {
          transform: rotate(90deg);
        }
        .gator-home .back-to-top:hover {
          color: #68cc35;
          border-color: #68cc35;
          transform: translateY(-3px);
        }
        @media (prefers-reduced-motion: reduce) {
          .gator-home .back-to-top {
            transition: none;
          }
        }
        /* Phones scroll fast enough on their own. */
        @media (max-width: 760px) {
          .gator-home .back-to-top {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}
