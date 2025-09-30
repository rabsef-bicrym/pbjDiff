"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

/**
 * EmbeddingExplorer Component
 *
 * A self-contained, dependency-free embedding visualization component.
 * Projects high-dimensional vectors to 2D using PCA and renders an interactive canvas.
 *
 * Features:
 * - PCA projection: Reduces embeddings to 2D for visualization
 * - Focus mode: Click a node to see semantic relationships radially
 * - Cosine similarity edges: Shows similarity between focused node and neighbors
 * - Document aggregation: Combines chunks by document ID for cleaner visualization
 * - K-means clustering: Groups similar documents (when labels not provided)
 * - Interactive controls: Pan, zoom, hover tooltips
 * - Export: PNG image and JSON data export
 *
 * No external graphing libraries - all rendering is custom canvas code.
 */

// ---------------- Types ----------------
type EmbeddingItem = { id: string; vector: number[]; text?: string; group?: string; meta?: Record<string, string | number> };
type Props = { items?: EmbeddingItem[]; labelKey?: keyof EmbeddingItem; k?: number };

// ---------------- Small utilities ----------------
function randn() { let u = 0, v = 0; while (u === 0) u = Math.random(); while (v === 0) v = Math.random(); return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v) }
function clamp(x: number, a: number, b: number) { return Math.max(a, Math.min(b, x)) }
function lerp(a: number, b: number, t: number) { return a + (b - a) * t }
function easeInOut(t: number) { return t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2 }

// ---------------- Sample data ----------------
function makeSample(n = 240, dim = 64): EmbeddingItem[] {
  const seeds = [
    { id: "explicit-ordered", text: "Lay out two slices, spread peanut butter on one, jelly on the other, combine." },
    { id: "robotic", text: "Acquire bread, knife, peanut paste, fruit gel. Apply paste to substrate A, gel to substrate B." },
    { id: "kid-friendly", text: "Take two breads, put PB on one, jelly on the other, smush together." },
    { id: "bullet-list", text: "1) Bread 2) PB 3) Jelly 4) Assemble 5) Eat" },
    { id: "edge-case", text: "Explain for an alien with no concept of slice or smearing." },
    { id: "constraint", text: "No knife allowed. Use spoon or packet technique." },
  ];
  const centers: number[][] = seeds.map(() => Array.from({ length: dim }, () => randn()));
  const out: EmbeddingItem[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % centers.length;
    const base = centers[c];
    const v = base.map((x) => x + randn() * 0.25);
    out.push({ id: `${seeds[c].id}-${i}`, text: seeds[c].text, vector: v, group: seeds[c].id });
  }
  return out;
}

// ---------------- Linear algebra (PCA) ----------------
function normalizeVec(v: number[]): number[] { let s = 0; for (const x of v) s += x * x; const n = Math.sqrt(s) || 1; return v.map((x) => x / n) }
function centerMatrix(X: number[][]): { Xc: number[][]; mean: number[] } { const n = X.length, d = X[0].length; const mean = Array(d).fill(0); for (let i=0;i<n;i++) for (let j=0;j<d;j++) mean[j]+=X[i][j]; for (let j=0;j<d;j++) mean[j]/=n; const Xc = Array.from({length:n},(_,i)=>Array.from({length:d},(_,j)=>X[i][j]-mean[j])); return { Xc, mean } }
function dot(a:number[],b:number[]){ let s=0; for(let i=0;i<a.length;i++) s+=a[i]*b[i]; return s }
function matVec(A:number[][],v:number[]){ const d=v.length, out=Array(d).fill(0); for(let i=0;i<d;i++){ let s=0; const row=A[i]; for(let j=0;j<d;j++) s+=row[j]*v[j]; out[i]=s } return out }
function vnorm(v:number[]){ return Math.sqrt(dot(v,v))||1 }
function powerIteration(A:number[][], iters=200){ const d=A.length; let v=Array.from({length:d},()=>Math.random()-0.5); for(let t=0;t<iters;t++){ const Av=matVec(A,v); const n=vnorm(Av); v=Av.map(x=>x/n) } const val=dot(v,matVec(A,v)); return { vec:v, val } }
function pca2(X:number[][]){ const {Xc}=centerMatrix(X); const n=Xc.length,d=Xc[0].length; const cov=Array.from({length:d},()=>Array(d).fill(0)); for(let i=0;i<n;i++){ const xi=Xc[i]; for(let a=0;a<d;a++){ const xia=xi[a]; for(let b=0;b<d;b++) cov[a][b]+=xia*xi[b] } } for(let a=0;a<d;a++) for(let b=0;b<d;b++) cov[a][b]/=Math.max(1,n-1); const e1=powerIteration(cov,140); const cov2=Array.from({length:d},(_,i)=>Array.from({length:d},(_,j)=>cov[i][j]-e1.val*e1.vec[i]*e1.vec[j])); const e2=powerIteration(cov2,140); const W=[e1.vec,e2.vec]; const Y=Xc.map(row=>[dot(row,W[0]), dot(row,W[1])]); return { Y, comps:W, vars:[e1.val,e2.val] }
}

// ---------------- KMeans & cosine ----------------
function kmeans(X:number[][],k:number,iters=80){ const n=X.length,d=X[0].length; const seeds=Array.from({length:k},()=>Math.floor(Math.random()*n)); const C=seeds.map(i=>X[i].slice()); const L=Array(n).fill(0); for(let t=0;t<iters;t++){ let changed=false; for(let i=0;i<n;i++){ let best=0,bd=Infinity; for(let c=0;c<k;c++){ let s=0; for(let j=0;j<d;j++){ const df=X[i][j]-C[c][j]; s+=df*df } if(s<bd){ bd=s; best=c } } if(L[i]!==best){ L[i]=best; changed=true } } const counts=Array(k).fill(0), sums=Array.from({length:k},()=>Array(d).fill(0)); for(let i=0;i<n;i++){ const c=L[i]; counts[c]++; for(let j=0;j<d;j++) sums[c][j]+=X[i][j] } for(let c=0;c<k;c++){ if(counts[c]===0){ C[c]=X[Math.floor(Math.random()*n)].slice(); continue } for(let j=0;j<d;j++) C[c][j]=sums[c][j]/counts[c] } if(!changed) break } return L }
function cosine(a:number[],b:number[]){ let s=0,na=0,nb=0; for(let i=0;i<a.length;i++){ s+=a[i]*b[i]; na+=a[i]*a[i]; nb+=b[i]*b[i] } const d=(Math.sqrt(na)||1)*(Math.sqrt(nb)||1); return s/d }

// ---------------- Color & styling ----------------
function palette(n:number){ const base=["#00A3FF","#00E396","#FEB019","#FF4560","#775DD0","#F86624","#2E294E","#E71D36","#3F88C5","#2EC4B6","#B794F4","#60D394","#EE4266","#FFD23F","#7C90DB"]; if(n<=base.length) return base.slice(0,n); const out=[...base]; for(let i=0;i<n-base.length;i++){ const hue=Math.round((360*i)/(n-base.length+1)); out.push(`hsl(${hue}, 70%, 55%)`) } return out }
const BG_GRADIENT = ["#0B1020","#101a33"]; const VIGNETTE = "rgba(0,0,0,0.65)";

// ---------------- Layout helpers ----------------
function buildScale(points:number[][], w:number, h:number, pad=40){ const xs=points.map(p=>p[0]); const ys=points.map(p=>p[1]); const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys); const xr=xmax-xmin||1, yr=ymax-ymin||1; const sx=(w-2*pad)/xr, sy=(h-2*pad)/yr; const s=Math.min(sx,sy); const cx=pad - xmin*s, cy=pad - ymin*s; return { s,cx,cy } }
function toCanvas(points:number[][], sc:{s:number;cx:number;cy:number}, pan:{x:number;y:number}, zoom:number){ return points.map(([x,y])=>[x*sc.s*zoom+sc.cx+pan.x, y*sc.s*zoom+sc.cy+pan.y]) }
function nearest(p:[number,number], pts:[number,number][]) { let bi=-1, bd=1e18; for(let i=0;i<pts.length;i++){ const dx=p[0]-pts[i][0]; const dy=p[1]-pts[i][1]; const d=dx*dx+dy*dy; if(d<bd){ bd=d; bi=i } } return { i: bi, d: Math.sqrt(bd) } }

// ---------------- Main component ----------------
const EmbeddingExplorer: React.FC<Props> = ({ items, labelKey = "group", k = 6 }) => {
  const data = useMemo(() => (items?.length ? items : makeSample()), [items]);
  const [normalize, setNormalize] = useState(true);

  // Aggregate chunks by document
  const aggregatedData = useMemo(() => {
    const docMap = new Map<string, {items: EmbeddingItem[], avgVector: number[]}>();

    for (const item of data) {
      const docId = item.group || item.id;
      if (!docMap.has(docId)) {
        docMap.set(docId, {items: [], avgVector: []});
      }
      docMap.get(docId)!.items.push(item);
    }

    // Average embeddings for each document
    const result: EmbeddingItem[] = [];
    for (const [docId, {items}] of docMap) {
      const dim = items[0].vector.length;
      const avgVector = Array(dim).fill(0);

      for (const item of items) {
        for (let i = 0; i < dim; i++) {
          avgVector[i] += item.vector[i];
        }
      }

      for (let i = 0; i < dim; i++) {
        avgVector[i] /= items.length;
      }

      // Combine text from all chunks
      const fullText = items.map(it => it.text).filter(Boolean).join('\n\n');

      result.push({
        id: docId,
        vector: avgVector,
        text: fullText,
        group: docId,
        meta: { chunkCount: items.length }
      });
    }

    return result;
  }, [data]);

  const X = useMemo(() => aggregatedData.map((it) => (normalize ? normalizeVec(it.vector) : it.vector)), [aggregatedData, normalize]);
  const proj = useMemo(() => pca2(X), [X]);

  const provided = useMemo(() => aggregatedData.map((d) => String(d[labelKey] ?? "")), [aggregatedData, labelKey]);
  const hasLabels = useMemo(() => provided.some((v) => v && v.length > 0), [provided]);
  const [K, setK] = useState(k);
  const labels = useMemo(() => { if (hasLabels) { const uniq = Array.from(new Set(provided)); const map=new Map<string,number>(); uniq.forEach((v,i)=>map.set(v,i)); return provided.map(v=>map.get(v) ?? 0) } return kmeans(X, K) }, [X, provided, hasLabels, K]);
  const labelNames = useMemo(() => { if (hasLabels) return Array.from(new Set(provided)); const m=Math.max(...labels)+1; return Array.from({length:m},(_,i)=>`Cluster ${i+1}`) }, [hasLabels, provided, labels]);
  const colors = useMemo(() => palette(labelNames.length), [labelNames.length]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState<{ w:number; h:number }>({ w: 960, h: 600 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [hover, setHover] = useState<number | null>(null);
  const hoverRef = useRef<number | null>(null); // Ref for hover to avoid stale closures
  const [selected, setSelected] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [edgeK, setEdgeK] = useState(16);
  const [anim, setAnim] = useState<{ from:[number,number][]; to:[number,number][]; t:number; active:boolean } | null>(null);
  const [pulse, setPulse] = useState(0);
  const [selectedForDetail, setSelectedForDetail] = useState<number | null>(null);

  // Keep hoverRef in sync with hover state
  useEffect(() => {
    hoverRef.current = hover;
  }, [hover]);

  useEffect(() => { const el = canvasRef.current?.parentElement; if (!el) return; const ob = new ResizeObserver(() => setSize({ w: el.clientWidth, h: Math.max(460, el.clientHeight) })); ob.observe(el); return () => ob.disconnect() }, []);

  const scale = useMemo(() => buildScale(proj.Y, size.w, size.h), [proj.Y, size]);
  const basePts = useMemo(() => toCanvas(proj.Y, scale, pan, zoom) as [number,number][], [proj.Y, scale, pan, zoom]);
  const [currentPts, setCurrentPts] = useState<[number,number][]>(basePts);

  // Re-project points based on similarity to the focused point
  // Points that are "different in the same way" should cluster together
  // Memoized with useCallback to stabilize the function reference
  const buildFocusLayout = React.useCallback((i:number): [number,number][] => {
    const cx = size.w/2, cy = size.h/2;

    // Calculate similarities to focused point
    const sims = X.map((v, idx) => ({
      idx,
      sim: cosine(X[i], v),
      vector: v
    }));

    const others = sims.filter(s => s.idx !== i);

    // Find the actual range of similarities in this dataset
    const simValues = others.map(s => s.sim);
    const minSim = Math.min(...simValues);
    const maxSim = Math.max(...simValues);
    const simRange = maxSim - minSim || 1;

    // For each point, calculate its "difference vector" from the focused point
    // Points with similar difference vectors are "different in the same way"
    const withDiffVectors = others.map(s => {
      const diffVector = X[i].map((val, dim) => s.vector[dim] - val);
      return { ...s, diffVector };
    });

    // Run PCA on the difference vectors to get 2D positions for angular placement
    const diffVectors = withDiffVectors.map(s => s.diffVector);
    const diffProj = pca2(diffVectors);

    // Calculate available radius based on canvas size
    const maxR = Math.min(size.w, size.h) / 2 - 40;

    const out: [number,number][] = Array(X.length);
    out[i] = [cx, cy]; // Focused point at center

    for (let j = 0; j < others.length; j++) {
      const s = withDiffVectors[j];

      // Normalize similarity to [0, 1] based on actual data range
      const normalizedSim = (s.sim - minSim) / simRange;

      // Map to radius: high similarity = close to center, low similarity = far
      const radius = maxR * (1 - normalizedSim);

      // Use PCA of difference vectors for angular position
      // This clusters "different in the same way" items together
      const [dx, dy] = diffProj.Y[j];
      const angle = Math.atan2(dy, dx);

      out[s.idx] = [
        cx + Math.cos(angle) * radius,
        cy + Math.sin(angle) * radius
      ];
    }

    return out as [number,number][];
  }, [X, size.w, size.h]);

  useEffect(() => {
    const c = canvasRef.current; if (!c) return; const dpr = window.devicePixelRatio || 1;
    const ctx = c.getContext("2d"); if (!ctx) return;
    let raf = 0; let t0 = performance.now();
    function draw() {
      const now = performance.now(); const dt = (now - t0) / 1000; t0 = now; setPulse(p => (p + dt) % 1);
      c.width = Math.floor(size.w * dpr); c.height = Math.floor(size.h * dpr); c.style.width = `${size.w}px`; c.style.height = `${size.h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const grad = ctx.createLinearGradient(0,0,0,size.h);
      grad.addColorStop(0, BG_GRADIENT[0]); grad.addColorStop(1, BG_GRADIENT[1]);
      ctx.fillStyle = grad; ctx.fillRect(0,0,size.w,size.h);

      let pts: [number,number][] = basePts;
      if (anim && anim.active) {
        const t = easeInOut(clamp(anim.t, 0, 1));
        pts = anim.from.map((p, idx) => [ lerp(p[0], anim.to[idx][0], t), lerp(p[1], anim.to[idx][1], t) ]);
      } else if (focus != null) {
        pts = buildFocusLayout(focus);
      }

      // Store current points for hover detection
      setCurrentPts(pts);

      if (focus != null) {
        const center = pts[focus];
        const sims = X.map((v, idx) => ({ idx, sim: cosine(X[focus], v) })).sort((a,b)=>b.sim-a.sim);
        // Only draw edges for similarity > 0.7
        const neigh = sims.filter(s => s.idx !== focus && s.sim > 0.7).slice(0, edgeK);
        for (const n of neigh) {
          const p = pts[n.idx];
          // Map similarity from [0.7, 1] to better visual range
          const normalizedSim = (n.sim - 0.7) / 0.3; // 0 to 1 within the 0.7-1.0 range
          // Use exponential scaling for better visual distinction
          const alpha = clamp(Math.pow(normalizedSim, 0.5) * 0.95, 0.3, 0.98);
          const w = clamp(normalizedSim * 6 + 1, 1, 7);

          // Color based on similarity: very high = bright blue, high = cyan
          const hue = 200 + normalizedSim * 20; // 200 (cyan-blue) to 220 (blue)
          ctx.strokeStyle = `hsla(${hue}, 85%, 65%, ${alpha})`;
          ctx.lineWidth = w;
          ctx.beginPath();
          const midx = (center[0] + p[0]) / 2 + (focus % 2 ? 18 : -18);
          const midy = (center[1] + p[1]) / 2 + (focus % 2 ? -12 : 12);
          ctx.moveTo(center[0], center[1]);
          ctx.quadraticCurveTo(midx, midy, p[0], p[1]);
          ctx.stroke();
        }
      }

      ctx.globalCompositeOperation = "lighter";
      for (let ci=0; ci<labelNames.length; ci++) {
        const col = colors[ci % colors.length];
        for (let i=0;i<pts.length;i++) {
          if (labels[i] !== ci) continue;
          const [x,y] = pts[i];
          const glow = (focus===i ? 18 : 10) + (pulse*4);
          ctx.shadowColor = col; ctx.shadowBlur = glow;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(x,y, focus===i ? 6 : 4, 0, Math.PI*2); ctx.fill();
        }
      }
      ctx.globalCompositeOperation = "source-over";

      if (hover != null) {
        const [x,y] = pts[hover];
        ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x,y, 9, 0, Math.PI*2); ctx.stroke();
      }

      const vg = ctx.createRadialGradient(size.w/2,size.h/2, Math.min(size.w,size.h)*0.2, size.w/2,size.h/2, Math.max(size.w,size.h)*0.7);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, VIGNETTE);
      ctx.fillStyle = vg; ctx.fillRect(0,0,size.w,size.h);

      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size, basePts, colors, labels, labelNames, focus, anim, X, edgeK, pulse, hover, buildFocusLayout]);

  useEffect(() => {
    if (!anim || !anim.active) return; let id = 0; const loop = () => { setAnim(a => a ? { ...a, t: Math.min(1, a.t + 0.025) } : a); if (anim && anim.t < 1) { id = requestAnimationFrame(loop) } }; id = requestAnimationFrame(loop); return () => cancelAnimationFrame(id)
  }, [anim]);

  // Mouse interaction handlers
  useEffect(() => {
    const c=canvasRef.current;
    if(!c) return;

    let dragging=false;
    let last: {x:number;y:number}|null=null;

    const onDown=(e:MouseEvent)=>{
      dragging=true;
      last={x:e.clientX,y:e.clientY}
    };

    const onMove=(e:MouseEvent)=>{
      const rect=c.getBoundingClientRect();
      const mx=e.clientX-rect.left;
      const my=e.clientY-rect.top;
      const near=nearest([mx,my], currentPts);
      setHover(near.d<12?near.i:null);

      if (focus==null && dragging && last){
        const dx=e.clientX-last.x;
        const dy=e.clientY-last.y;
        setPan(p=>({x:p.x+dx,y:p.y+dy}));
        last={x:e.clientX,y:e.clientY}
      }
    };

    const onUp=()=>{
      dragging=false;
      last=null;
      // Use ref to get current hover value
      if (hoverRef.current!=null){
        setSelected(hoverRef.current);
      }
    };

    const onWheel=(e:WheelEvent)=>{
      if (focus!=null) return;
      e.preventDefault();
      const z=Math.exp(-e.deltaY*0.001);
      setZoom(v=>clamp(v*z,0.25,8))
    };

    c.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    c.addEventListener("wheel", onWheel, { passive:false });

    return ()=>{
      c.removeEventListener("mousedown", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      c.removeEventListener("wheel", onWheel)
    }
  }, [currentPts, focus]);

  const exportPNG = () => { const c=canvasRef.current; if(!c) return; const a=document.createElement("a"); a.href=c.toDataURL("image/png"); a.download="pbj-embeddings.png"; a.click() };
  const exportJSON = () => { const rows = aggregatedData.map((it,i)=>({ id:it.id, label: hasLabels ? String(it[labelKey]??"") : labelNames[labels[i]], x: proj.Y[i][0], y: proj.Y[i][1], text: it.text, meta: it.meta ?? {} })); const blob=new Blob([JSON.stringify(rows,null,2)],{type:"application/json"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="pbj-embeddings.json"; a.click(); URL.revokeObjectURL(url) };

  return (
    <div className="w-full h-full flex flex-col gap-4 p-4 bg-[#0b1020] text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="text-lg font-semibold tracking-wide">PB&J Instruction Space</div>
          <div className="opacity-60 text-sm">interactive embeddings explorer</div>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm opacity-90"><span>Normalize</span><input type="checkbox" checked={normalize} onChange={(e)=>setNormalize(e.target.checked)} /></label>
          {!hasLabels && (
            <label className="flex items-center gap-2 text-sm opacity-90"><span>K</span><input type="range" min={2} max={24} step={1} value={K} onChange={(e)=>setK(Number(e.target.value))} /><span className="tabular-nums w-8 text-right">{K}</span></label>
          )}
          <label className="flex items-center gap-2 text-sm opacity-90"><span>Edges</span><input type="range" min={1} max={48} step={1} value={edgeK} onChange={(e)=>setEdgeK(Number(e.target.value))} /><span className="tabular-nums w-10 text-right">{edgeK}</span></label>
          <button onClick={exportPNG} className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 transition border border-white/15">PNG</button>
          <button onClick={exportJSON} className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 transition border border-white/15">JSON</button>
        </div>
      </div>

      <div className="flex gap-4 h-[560px]">
        <div className="flex-1 rounded-2xl overflow-hidden border border-white/10 shadow-[0_0_0_1px_rgba(255,255,255,0.05)] relative">
          <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
          {selected != null && (
            <div
              className="absolute"
              style={{ left: 16, bottom: 16, right: 16, maxWidth: 500 }}
            >
              <div className="backdrop-blur bg-black/90 rounded-xl p-4 border border-white/20 shadow-2xl">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <div className="text-xs uppercase tracking-wide opacity-70">{ hasLabels ? String(aggregatedData[selected][labelKey] ?? "") : labelNames[labels[selected]] }</div>
                    <div className="text-lg font-semibold">{aggregatedData[selected].id}</div>
                    {aggregatedData[selected].meta?.chunkCount && (
                      <div className="text-xs opacity-60">{aggregatedData[selected].meta.chunkCount} chunks</div>
                    )}
                  </div>
                  <button
                    onClick={() => setSelected(null)}
                    className="text-white/60 hover:text-white text-xl leading-none"
                  >
                    ×
                  </button>
                </div>
                {focus != null && focus !== selected && (
                  <div className="text-xs opacity-70 mb-2">
                    Similarity to focus: {cosine(X[focus], X[selected]).toFixed(3)}
                  </div>
                )}
                <div className="text-sm opacity-90 mb-3 max-h-32 overflow-y-auto">
                  {aggregatedData[selected].text ?? "No text available"}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const from = focus != null ? buildFocusLayout(focus) : basePts;
                      const to = buildFocusLayout(selected);
                      setAnim({ from, to, t:0, active:true });
                      setFocus(selected);
                    }}
                    className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded transition"
                  >
                    Re-center on this
                  </button>
                  {focus != null && (
                    <button
                      onClick={() => {
                        const from = buildFocusLayout(focus);
                        const to = basePts;
                        setAnim({ from, to, t:0, active:true });
                        setFocus(null);
                      }}
                      className="px-3 py-1.5 bg-gray-600 hover:bg-gray-700 text-white text-sm rounded transition"
                    >
                      Reset view
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="w-72 flex flex-col gap-3">
          <div className="rounded-2xl border border-white/10 p-3">
            <div className="text-sm font-semibold mb-2 opacity-90">Legend</div>
            <div className="flex flex-wrap gap-2">
              {labelNames.map((name, i) => (
                <div key={i} className="flex items-center gap-2 text-xs px-2 py-1 rounded-full border border-white/10 bg-white/5">
                  <span className="inline-block w-3 h-3 rounded-full" style={{ background: colors[i] }} />
                  <span className="opacity-90">{name}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 p-3 opacity-80 text-xs leading-relaxed">
            <div><span className="opacity-70">n</span> = {aggregatedData.length} docs &nbsp; <span className="opacity-70">d</span> = {X[0]?.length ?? 0}</div>
            <div><span className="opacity-70">focus</span>: {focus==null?"none":focus}</div>
            <div><span className="opacity-70">var1</span>: {proj.vars[0].toFixed(3)} &nbsp; <span className="opacity-70">var2</span>: {proj.vars[1].toFixed(3)}</div>
            <div className="mt-2 opacity-70">Tip: click a point to center; click again to exit. Pan/zoom in free mode.</div>
          </div>
        </div>
      </div>

      {/* Full text modal */}
      {selectedForDetail != null && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-8"
          onClick={() => setSelectedForDetail(null)}
        >
          <div
            className="bg-[#0b1020] border border-white/20 rounded-2xl p-6 max-w-3xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="text-xs uppercase tracking-wide opacity-70">
                  {hasLabels ? String(data[selectedForDetail][labelKey] ?? "") : labelNames[labels[selectedForDetail]]}
                </div>
                <div className="text-lg font-semibold mt-1">{data[selectedForDetail].id}</div>
              </div>
              <button
                onClick={() => setSelectedForDetail(null)}
                className="text-white/60 hover:text-white text-2xl leading-none"
              >
                ×
              </button>
            </div>
            <div className="text-base leading-relaxed whitespace-pre-wrap">
              {data[selectedForDetail].text ?? "No text available"}
            </div>
          </div>
        </div>
      )}
    </div>
  )
};

export default EmbeddingExplorer;